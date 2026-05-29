from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.availability import DoctorAvailability
from app.models.appointment import Appointment, AppointmentStatus

router = APIRouter()

DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

DAY_INDEX = {d: i for i, d in enumerate(DAYS)}


class AvailabilitySet(BaseModel):
    available_slots: Dict[str, List[str]]  # {"monday": ["09:00 AM", ...], ...}


@router.get("/doctor/{doctor_id}")
def get_doctor_availability(
    doctor_id: int,
    db: Session = Depends(get_db),
):
    """Public endpoint — returns available slots for a doctor by day-of-week."""
    avail = db.query(DoctorAvailability).filter(
        DoctorAvailability.doctor_id == doctor_id
    ).first()
    if not avail:
        return {"doctor_id": doctor_id, "available_slots": {}}
    return {"doctor_id": doctor_id, "available_slots": avail.available_slots}


@router.get("/doctor/{doctor_id}/date/{date}")
def get_available_slots_for_date(
    doctor_id: int,
    date: str,
    db: Session = Depends(get_db),
):
    """Return available (not yet booked) time slots for a doctor on a specific date."""
    from datetime import datetime as dt
    try:
        d = dt.strptime(date, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    day_name = DAYS[d.weekday()]

    avail = db.query(DoctorAvailability).filter(
        DoctorAvailability.doctor_id == doctor_id
    ).first()
    all_slots = []
    if avail and avail.available_slots:
        all_slots = avail.available_slots.get(day_name, [])

    booked = db.query(Appointment).filter(
        Appointment.doctor_id == doctor_id,
        Appointment.appointment_date == date,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
    ).all()
    booked_times = {a.appointment_time for a in booked}

    available = [s for s in all_slots if s not in booked_times]
    return {
        "date": date,
        "day": day_name,
        "all_slots": all_slots,
        "booked_slots": list(booked_times),
        "available_slots": available,
    }


@router.put("/me")
def set_my_availability(
    payload: AvailabilitySet,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Doctor sets their own weekly availability."""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can set availability")

    # Validate day names
    for day in payload.available_slots:
        if day not in DAYS:
            raise HTTPException(status_code=400, detail=f"Invalid day: {day}. Use {DAYS}")

    avail = db.query(DoctorAvailability).filter(
        DoctorAvailability.doctor_id == current_user.id
    ).first()

    if avail:
        avail.available_slots = payload.available_slots
    else:
        avail = DoctorAvailability(
            doctor_id=current_user.id,
            available_slots=payload.available_slots,
        )
        db.add(avail)

    db.commit()
    db.refresh(avail)
    return {"doctor_id": current_user.id, "available_slots": avail.available_slots}


@router.get("/me")
def get_my_availability(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can view their availability settings")

    avail = db.query(DoctorAvailability).filter(
        DoctorAvailability.doctor_id == current_user.id
    ).first()
    return {
        "doctor_id": current_user.id,
        "available_slots": avail.available_slots if avail else {},
    }
