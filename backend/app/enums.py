from enum import Enum


class UserRole(str, Enum):
    user = "user"
    organizer = "organizer"


class RegistrationStatus(str, Enum):
    confirmed = "confirmed"
    cancelled = "cancelled"
