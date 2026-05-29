from enum import Enum
from typing import Optional
from pydantic import BaseModel, EmailStr


class UserRole(str, Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"


class SignupRequest(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    password: str
    role: UserRole

    # Doctor-specific
    specialization: Optional[str] = None
    license_number: Optional[str] = None
    hospital: Optional[str] = None
    years_of_experience: Optional[int] = None

    # Patient-specific
    date_of_birth: Optional[str] = None
    blood_group: Optional[str] = None
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    full_name: str
    username: str
