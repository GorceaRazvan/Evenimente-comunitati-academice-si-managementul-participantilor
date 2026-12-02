from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from .enums import UserRole


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: UserRole = UserRole.user

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2 or len(value) > 80:
            raise ValueError("Numele trebuie sa aiba intre 2 si 80 de caractere")
        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value or "." not in value.split("@")[-1]:
            raise ValueError("Adresa de email nu este valida")
        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Parola trebuie sa aiba cel putin 8 caractere")
        return value


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: UserRole


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class EventCreate(BaseModel):
    title: str
    description: str
    location: str
    event_date: datetime
    capacity: Optional[int] = None

    @field_validator("title", "location")
    @classmethod
    def validate_short_text(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 3:
            raise ValueError("Campul trebuie sa aiba cel putin 3 caractere")
        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 10:
            raise ValueError("Descrierea trebuie sa aiba cel putin 10 caractere")
        return value

    @field_validator("capacity")
    @classmethod
    def validate_capacity(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and value < 1:
            raise ValueError("Capacitatea trebuie sa fie pozitiva")
        return value


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    event_date: Optional[datetime] = None
    capacity: Optional[int] = None

    @model_validator(mode="after")
    def at_least_one_field(self):
        if not self.model_fields_set:
            raise ValueError("Este necesar cel putin un camp de actualizat")
        return self


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    location: str
    event_date: datetime
    capacity: Optional[int]
    organizer_id: int
    organizer_name: str
    registered_count: int
    is_registered: bool = False


class RegistrationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    event_title: str
    event_date: datetime
    location: str
    status: str
    created_at: datetime
    has_feedback: bool = False


class FeedbackCreate(BaseModel):
    rating: int
    comment: Optional[str] = None

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, value: int) -> int:
        if value < 1 or value > 5:
            raise ValueError("Nota trebuie sa fie intre 1 si 5")
        return value

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = value.strip()
        if len(value) > 500:
            raise ValueError("Comentariul poate avea cel mult 500 de caractere")
        return value or None


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    user_id: int
    user_name: str
    rating: int
    comment: Optional[str]
    created_at: datetime


class MyActivityOut(BaseModel):
    registrations: list[RegistrationOut]
    organized_events: list[EventOut]
