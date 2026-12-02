from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture()
def client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register(client: TestClient, name: str, email: str, role: str = "user") -> dict:
    response = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": "Parola123!", "role": role},
    )
    assert response.status_code == 201, response.text
    return response.json()


def event_payload(event_date: datetime) -> dict:
    return {
        "title": "Conferinta de testare",
        "description": "Eveniment folosit in scenariile de testare automate.",
        "location": "Aula 1",
        "event_date": event_date.isoformat(),
        "capacity": 2,
    }


def test_health_and_validation(client: TestClient):
    assert client.get("/api/health").json()["status"] == "ok"

    weak = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "invalid", "password": "123", "role": "user"},
    )
    assert weak.status_code == 422

    organizer = register(client, "Organizator Test", "org@test.ro", "organizer")
    duplicate = client.post(
        "/api/auth/register",
        json={
            "name": "Alt Organizator",
            "email": "org@test.ro",
            "password": "Parola123!",
            "role": "organizer",
        },
    )
    assert duplicate.status_code == 409

    forbidden = client.post(
        "/api/events", json=event_payload(datetime.now() + timedelta(days=7))
    )
    assert forbidden.status_code == 401

    regular = register(client, "Utilizator Test", "user@test.ro")
    forbidden = client.post(
        "/api/events",
        json=event_payload(datetime.now() + timedelta(days=7)),
        headers=auth_header(regular["access_token"]),
    )
    assert forbidden.status_code == 403

    assert organizer["user"]["role"] == "organizer"


def test_complete_end_to_end_flow(client: TestClient):
    organizer = register(client, "Ana Popescu", "ana@test.ro", "organizer")
    participant = register(client, "Maria Ionescu", "maria@test.ro")
    other = register(client, "Andrei Vasilescu", "andrei@test.ro")

    event_date = datetime.now() + timedelta(days=7)
    created = client.post(
        "/api/events",
        json=event_payload(event_date),
        headers=auth_header(organizer["access_token"]),
    )
    assert created.status_code == 201, created.text
    event_id = created.json()["id"]

    public_list = client.get("/api/events").json()
    assert any(event["id"] == event_id for event in public_list)

    registration = client.post(
        f"/api/events/{event_id}/register", headers=auth_header(participant["access_token"])
    )
    assert registration.status_code == 200, registration.text
    assert registration.json()["status"] == "confirmed"

    duplicate = client.post(
        f"/api/events/{event_id}/register", headers=auth_header(participant["access_token"])
    )
    assert duplicate.status_code == 409

    second = client.post(
        f"/api/events/{event_id}/register", headers=auth_header(other["access_token"])
    )
    assert second.status_code == 200, second.text

    full = register(client, "Utilizator Extra", "extra@test.ro")
    over_capacity = client.post(
        f"/api/events/{event_id}/register", headers=auth_header(full["access_token"])
    )
    assert over_capacity.status_code == 409
    assert "epuizat" in over_capacity.json()["detail"]

    detail = client.get(f"/api/events/{event_id}", headers=auth_header(participant["access_token"]))
    assert detail.json()["registered_count"] == 2
    assert detail.json()["is_registered"] is True

    feedback = client.post(
        f"/api/events/{event_id}/feedback",
        json={"rating": 5, "comment": "Eveniment foarte util."},
        headers=auth_header(participant["access_token"]),
    )
    assert feedback.status_code == 201, feedback.text
    duplicate_feedback = client.post(
        f"/api/events/{event_id}/feedback",
        json={"rating": 4},
        headers=auth_header(participant["access_token"]),
    )
    assert duplicate_feedback.status_code == 409

    feedback_list = client.get(
        f"/api/events/{event_id}/feedback",
        headers=auth_header(organizer["access_token"]),
    )
    assert feedback_list.status_code == 200
    assert len(feedback_list.json()) == 1

    activity = client.get(
        "/api/my-activity", headers=auth_header(participant["access_token"])
    ).json()
    assert activity["registrations"][0]["event_id"] == event_id
    assert activity["registrations"][0]["has_feedback"] is True
    assert activity["organized_events"] == []

    cancelled = client.delete(
        f"/api/events/{event_id}/register", headers=auth_header(other["access_token"])
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"


def test_organizer_can_update_only_own_event(client: TestClient):
    owner = register(client, "Owner", "owner@test.ro", "organizer")
    intruder = register(client, "Intruder", "intruder@test.ro", "organizer")

    created = client.post(
        "/api/events",
        json=event_payload(datetime.now() + timedelta(days=5)),
        headers=auth_header(owner["access_token"]),
    )
    event_id = created.json()["id"]

    forbidden = client.patch(
        f"/api/events/{event_id}",
        json={"title": "Titlu modificat"},
        headers=auth_header(intruder["access_token"]),
    )
    assert forbidden.status_code == 403

    updated = client.patch(
        f"/api/events/{event_id}",
        json={"title": "Titlu modificat"},
        headers=auth_header(owner["access_token"]),
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Titlu modificat"
