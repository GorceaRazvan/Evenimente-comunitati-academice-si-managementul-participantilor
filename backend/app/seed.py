from datetime import timedelta

from .config import utcnow
from .database import Base, SessionLocal, engine
from .models import Event, Feedback, Registration, User
from .security import hash_password

DEMO_PASSWORD = "Demo1234!"


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            print("Baza de date contine deja utilizatori; seed-ul nu a modificat nimic.")
            return

        organizer = User(
            name="Prof. Ana Popescu",
            email="organizer@unimeet.ro",
            password_hash=hash_password(DEMO_PASSWORD),
            role="organizer",
        )
        student = User(
            name="Maria Ionescu",
            email="student@unimeet.ro",
            password_hash=hash_password(DEMO_PASSWORD),
            role="user",
        )
        speaker = User(
            name="Andrei Vasilescu",
            email="speaker@unimeet.ro",
            password_hash=hash_password(DEMO_PASSWORD),
            role="user",
        )
        db.add_all([organizer, student, speaker])
        db.commit()

        conference = Event(
            organizer_id=organizer.id,
            title="Zilele Cercetarii Studentesti 2026",
            description="Conferinta anuala a studentilor de la Universitatea de Vest din Timisoara.",
            location="Aula Magna, UVT",
            event_date=utcnow() + timedelta(days=21),
            capacity=120,
        )
        workshop = Event(
            organizer_id=organizer.id,
            title="Workshop de Dezvoltare Web",
            description="Sesiune practica de React si API REST pentru studenti.",
            location="Lab 304, Bd. Vasile Parvan",
            event_date=utcnow() + timedelta(days=35),
            capacity=30,
        )
        past_event = Event(
            organizer_id=organizer.id,
            title="Sarbatoarea Comunitatii Academice",
            description="Intalnire de inceput de an pentru comunitatea academica.",
            location="Casa Studentilor",
            event_date=utcnow() - timedelta(days=10),
            capacity=50,
        )
        db.add_all([conference, workshop, past_event])
        db.commit()

        db.add_all(
            [
                Registration(event_id=conference.id, user_id=student.id),
                Registration(event_id=conference.id, user_id=speaker.id),
                Registration(event_id=workshop.id, user_id=student.id),
                Registration(event_id=past_event.id, user_id=student.id),
            ]
        )
        db.commit()

        db.add(
            Feedback(
                event_id=past_event.id,
                user_id=student.id,
                rating=5,
                comment="Eveniment foarte bine organizat.",
            )
        )
        db.commit()

        print("Seed completat cu succes.")
        print(f"Parola pentru toate conturile demo: {DEMO_PASSWORD}")
        print("organizer@unimeet.ro | student@unimeet.ro | speaker@unimeet.ro")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
