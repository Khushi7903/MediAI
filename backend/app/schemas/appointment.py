from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: str   # "YYYY-MM-DD"
    appointment_time: str   # "10:00 AM"
    reason: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: Optional[str] = None
    doctor_notes: Optional[str] = None


class UserBrief(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    specialization: Optional[str] = None
    hospital: Optional[str] = None
    years_of_experience: Optional[int] = None
    phone: Optional[str] = None
    profile_picture: Optional[str] = None

    class Config:
        from_attributes = True


class AppointmentResponse(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    appointment_date: str
    appointment_time: str
    reason: Optional[str] = None
    status: str
    doctor_notes: Optional[str] = None
    meet_link: Optional[str] = None
    is_paid: bool = False
    patient: UserBrief
    doctor: UserBrief
    created_at: datetime

    class Config:
        from_attributes = True
