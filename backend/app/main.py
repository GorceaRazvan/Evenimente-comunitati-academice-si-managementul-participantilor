from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .deps import get_current_user, get_optional_user, require_organizer
from .enums import RegistrationStatus, UserRole
from .models import Event, Feedback, Registration, User
from .schemas import (
    EventCreate,
    EventOut,
    EventUpdate,
    FeedbackCreate,
    FeedbackOut,
    LoginRequest,
    MyActivityOut,
    RegistrationOut,
    TokenOut,
    UserCreate,
    UserOut,
)
from .security import create_access_token, hash_password, verify_password


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="UniMeet API (beta)",
    description="API beta pentru platforma de evenimente academice UniMeet",
    version="0.1.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_or_404(db: Session, model, object_id: int, label: str):
    item = db.get(model, object_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{label} inexistent")
    return item


def require_event_owner(event: Event, user: User) -> None:
    if event.organizer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doar organizatorul evenimentului poate efectua aceasta actiune",
        )


def event_to_out(event: Event, db: Session, current_user: Optional[User] = None) -> EventOut:
    registered_count = (
        db.query(func.count(Registration.id))
        .filter(
            Registration.event_id == event.id,
            Registration.status == RegistrationStatus.confirmed.value,
        )
        .scalar()
        or 0
    )
    is_registered = False
    if current_user is not None:
        is_registered = (
            db.query(Registration)
            .filter(
                Registration.event_id == event.id,
                Registration.user_id == current_user.id,
                Registration.status == RegistrationStatus.confirmed.value,
            )
            .first()
            is not None
        )
    return EventOut(
        id=event.id,
        title=event.title,
        description=event.description,
        location=event.location,
        event_date=event.event_date,
        capacity=event.capacity,
        organizer_id=event.organizer_id,
        organizer_name=event.organizer.name,
        registered_count=registered_count,
        is_registered=is_registered,
    )


def feedback_to_out(feedback: Feedback) -> FeedbackOut:
    return FeedbackOut(
        id=feedback.id,
        event_id=feedback.event_id,
        user_id=feedback.user_id,
        user_name=feedback.user.name,
        rating=feedback.rating,
        comment=feedback.comment,
        created_at=feedback.created_at,
    )


def registration_to_out(registration: Registration, db: Session) -> RegistrationOut:
    has_feedback = (
        db.query(Feedback)
        .filter(
            Feedback.event_id == registration.event_id,
            Feedback.user_id == registration.user_id,
        )
        .first()
        is not None
    )
    return RegistrationOut(
        id=registration.id,
        event_id=registration.event_id,
        event_title=registration.event.title,
        event_date=registration.event.event_date,
        location=registration.event.location,
        status=registration.status,
        created_at=registration.created_at,
        has_feedback=has_feedback,
    )


@app.get("/api/health")
def health():
    return {"status": "ok", "app": "UniMeet", "version": "0.1.0-beta"}


@app.post("/api/auth/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    exists = db.query(User).filter(User.email == payload.email).first()
    if exists:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Emailul este deja folosit")
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role.value,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.email, user.role)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@app.post("/api/auth/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Email sau parola gresita"
        )
    token = create_access_token(user.email, user.role)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@app.get("/api/events", response_model=list[EventOut])
def list_events(
    upcoming: bool = Query(False, description="Intoarce doar evenimentele viitoare"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    query = db.query(Event)
    if upcoming:
        from .config import utcnow

        query = query.filter(Event.event_date >= utcnow())
    events = query.order_by(Event.event_date).all()
    return [event_to_out(event, db, current_user) for event in events]


@app.get("/api/events/{event_id}", response_model=EventOut)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    event = get_or_404(db, Event, event_id, "Evenimentul")
    return event_to_out(event, db, current_user)


@app.post("/api/events", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    organizer: User = Depends(require_organizer),
):
    event = Event(
        organizer_id=organizer.id,
        title=payload.title,
        description=payload.description,
        location=payload.location,
        event_date=payload.event_date,
        capacity=payload.capacity,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event_to_out(event, db, organizer)


@app.patch("/api/events/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    organizer: User = Depends(require_organizer),
):
    event = get_or_404(db, Event, event_id, "Evenimentul")
    require_event_owner(event, organizer)
    for field in payload.model_fields_set:
        setattr(event, field, getattr(payload, field))
    db.commit()
    db.refresh(event)
    return event_to_out(event, db, organizer)


@app.post("/api/events/{event_id}/register", response_model=RegistrationOut)
def register_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    event = get_or_404(db, Event, event_id, "Evenimentul")
    registration = db.query(Registration).filter(
        Registration.event_id == event.id, Registration.user_id == user.id
    ).first()

    if registration and registration.status == RegistrationStatus.confirmed.value:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Esti deja inscris")

    if event.capacity is not None:
        confirmed = (
            db.query(func.count(Registration.id))
            .filter(
                Registration.event_id == event.id,
                Registration.status == RegistrationStatus.confirmed.value,
            )
            .scalar()
            or 0
        )
        if confirmed >= event.capacity:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Locurile s-au epuizat")

    if registration is None:
        registration = Registration(event_id=event.id, user_id=user.id)
        db.add(registration)
    else:
        registration.status = RegistrationStatus.confirmed.value

    db.commit()
    db.refresh(registration)
    return registration_to_out(registration, db)


@app.delete("/api/events/{event_id}/register", response_model=RegistrationOut)
def cancel_registration(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    registration = (
        db.query(Registration)
        .filter(Registration.event_id == event_id, Registration.user_id == user.id)
        .first()
    )
    if registration is None or registration.status == RegistrationStatus.cancelled.value:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inscrierea nu exista")
    registration.status = RegistrationStatus.cancelled.value
    db.commit()
    db.refresh(registration)
    return registration_to_out(registration, db)


@app.post(
    "/api/events/{event_id}/feedback",
    response_model=FeedbackOut,
    status_code=status.HTTP_201_CREATED,
)
def create_feedback(
    event_id: int,
    payload: FeedbackCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    get_or_404(db, Event, event_id, "Evenimentul")
    registration = (
        db.query(Registration)
        .filter(
            Registration.event_id == event_id,
            Registration.user_id == user.id,
            Registration.status == RegistrationStatus.confirmed.value,
        )
        .first()
    )
    if registration is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Doar participantii pot lasa feedback"
        )
    existing = (
        db.query(Feedback)
        .filter(Feedback.event_id == event_id, Feedback.user_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ai lasat deja feedback")
    feedback = Feedback(
        event_id=event_id,
        user_id=user.id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(feedback)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Feedback duplicat")
    db.refresh(feedback)
    return feedback_to_out(feedback)


@app.get("/api/events/{event_id}/feedback", response_model=list[FeedbackOut])
def list_feedback(
    event_id: int,
    db: Session = Depends(get_db),
    organizer: User = Depends(require_organizer),
):
    event = get_or_404(db, Event, event_id, "Evenimentul")
    require_event_owner(event, organizer)
    feedbacks = db.query(Feedback).filter(Feedback.event_id == event.id).all()
    return [feedback_to_out(feedback) for feedback in feedbacks]


@app.get("/api/my-activity", response_model=MyActivityOut)
def my_activity(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    registrations = (
        db.query(Registration)
        .filter(Registration.user_id == user.id)
        .order_by(Registration.created_at.desc())
        .all()
    )
    organized = []
    if user.role == UserRole.organizer.value:
        organized = (
            db.query(Event)
            .filter(Event.organizer_id == user.id)
            .order_by(Event.event_date)
            .all()
        )
    return MyActivityOut(
        registrations=[registration_to_out(item, db) for item in registrations],
        organized_events=[event_to_out(item, db, user) for item in organized],
    )
