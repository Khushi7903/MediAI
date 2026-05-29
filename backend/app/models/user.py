import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=True)   # nullable for Google OAuth users
    role = Column(Enum(UserRole), nullable=False, default=UserRole.PATIENT)

    # Common profile fields
    phone = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True)
    bio = Column(Text, nullable=True)

    # Doctor-specific fields
    specialization = Column(String, nullable=True)
    license_number = Column(String, nullable=True)
    hospital = Column(String, nullable=True)
    years_of_experience = Column(Integer, nullable=True)

    # Patient-specific fields
    date_of_birth = Column(String, nullable=True)
    blood_group = Column(String, nullable=True)
    medical_history = Column(Text, nullable=True)
    allergies = Column(String, nullable=True)
    emergency_contact = Column(String, nullable=True)

    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    google_id = Column(String, unique=True, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    articles = relationship("Article", back_populates="author")
