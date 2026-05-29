from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.schemas.user import UserResponse


class PrescriptionCreate(BaseModel):
    appointment_id: int
    diagnosis: Optional[str] = None
    medications: Optional[str] = None
    instructions: Optional[str] = None
    follow_up_date: Optional[str] = None


class PrescriptionUpdate(BaseModel):
    diagnosis: Optional[str] = None
    medications: Optional[str] = None
    instructions: Optional[str] = None
    follow_up_date: Optional[str] = None


class PrescriptionResponse(BaseModel):
    id: int
    appointment_id: int
    doctor_id: int
    patient_id: int
    diagnosis: Optional[str] = None
    medications: Optional[str] = None
    instructions: Optional[str] = None
    follow_up_date: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    doctor: Optional[UserResponse] = None
    patient: Optional[UserResponse] = None

    class Config:
        from_attributes = True
