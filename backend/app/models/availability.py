from sqlalchemy import Column, Integer, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class DoctorAvailability(Base):
    __tablename__ = "doctor_availability"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)

    # {"monday": ["09:00 AM", "10:00 AM"], "tuesday": [...], ...}
    available_slots = Column(JSON, nullable=False, default=dict)

    doctor = relationship("User", foreign_keys=[doctor_id])
