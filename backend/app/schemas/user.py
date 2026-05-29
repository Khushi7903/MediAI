from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr


class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    role: str
    phone: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None

    # Doctor fields
    specialization: Optional[str] = None
    license_number: Optional[str] = None
    hospital: Optional[str] = None
    years_of_experience: Optional[int] = None

    # Patient fields
    date_of_birth: Optional[str] = None
    blood_group: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact: Optional[str] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None

    # Doctor fields
    specialization: Optional[str] = None
    hospital: Optional[str] = None
    years_of_experience: Optional[int] = None

    # Patient fields
    date_of_birth: Optional[str] = None
    blood_group: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact: Optional[str] = None
