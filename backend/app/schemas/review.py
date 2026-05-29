from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator


class ReviewCreate(BaseModel):
    appointment_id: int
    rating: int
    comment: Optional[str] = None

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, v):
        if v < 1 or v > 5:
            raise ValueError("Rating must be between 1 and 5")
        return v


class ReviewResponse(BaseModel):
    id: int
    appointment_id: int
    doctor_id: int
    patient_id: int
    rating: int
    comment: Optional[str]
    created_at: datetime
    patient_name: Optional[str] = None

    model_config = {"from_attributes": True}


class DoctorRatingSummary(BaseModel):
    doctor_id: int
    average_rating: float
    total_reviews: int
    rating_breakdown: dict  # {1: count, 2: count, ...}
