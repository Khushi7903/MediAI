from typing import List, Optional
import random, string
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.appointment import Appointment, AppointmentStatus
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate, AppointmentResponse

router = APIRouter()


def _generate_meet_link() -> str:
    """Generate a Google Meet-style link code."""
    def seg(n): return ''.join(random.choices(string.ascii_lowercase, k=n))
    return f"https://meet.google.com/{seg(3)}-{seg(4)}-{seg(3)}"


@router.post("/", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can book appointments")

    doctor = db.query(User).filter(
        User.id == payload.doctor_id,
        User.role == UserRole.DOCTOR,
        User.is_active == True,
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # Prevent duplicate booking for same slot
    existing = db.query(Appointment).filter(
        Appointment.doctor_id == payload.doctor_id,
        Appointment.appointment_date == payload.appointment_date,
        Appointment.appointment_time == payload.appointment_time,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="This slot is already booked")

    appt = Appointment(
        patient_id=current_user.id,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        reason=payload.reason,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return appt


@router.get("/my", response_model=List[AppointmentResponse])
def my_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.PATIENT:
        return (
            db.query(Appointment)
            .filter(Appointment.patient_id == current_user.id)
            .order_by(Appointment.appointment_date.desc(), Appointment.appointment_time)
            .all()
        )
    else:
        return (
            db.query(Appointment)
            .filter(Appointment.doctor_id == current_user.id)
            .order_by(Appointment.appointment_date.asc(), Appointment.appointment_time)
            .all()
        )


@router.put("/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: int,
    payload: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if current_user.role == UserRole.PATIENT:
        if appt.patient_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        if payload.status and payload.status != AppointmentStatus.CANCELLED:
            raise HTTPException(status_code=403, detail="Patients can only cancel appointments")
    elif current_user.role == UserRole.DOCTOR:
        if appt.doctor_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(appt, field, value)

    # Auto-generate Meet link when doctor confirms
    if payload.status == AppointmentStatus.CONFIRMED and not appt.meet_link:
        appt.meet_link = _generate_meet_link()

    db.commit()
    db.refresh(appt)
    return appt


@router.post("/{appointment_id}/payment-order")
def create_payment_order(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a Razorpay order for confirmed appointment consultation fee."""
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if appt.status != AppointmentStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Appointment not confirmed yet")

    from app.core.config import settings
    # Amount in paise (₹500 = 50000 paise)
    amount = 50000

    # Demo fallback only when keys are absent / still placeholders
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        return {"order_id": f"order_demo_{appointment_id}", "amount": amount,
                "currency": "INR", "key": "rzp_test_demo", "appointment_id": appointment_id,
                "demo": True}

    import razorpay
    client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    order = client.order.create({"amount": amount, "currency": "INR", "payment_capture": 1})
    return {"order_id": order["id"], "amount": amount, "currency": "INR",
            "key": settings.RAZORPAY_KEY_ID, "appointment_id": appointment_id}


@router.post("/{appointment_id}/mark-paid")
def mark_appointment_paid(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark an appointment's consultation fee as paid after successful Razorpay payment."""
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    appt.is_paid = True
    db.commit()
    db.refresh(appt)
    return {"success": True, "appointment_id": appointment_id, "is_paid": True}


@router.get("/doctor/{doctor_id}/slots")
def get_booked_slots(
    doctor_id: int,
    date: str,
    db: Session = Depends(get_db),
):
    """Return already-booked time slots for a doctor on a given date."""
    booked = db.query(Appointment).filter(
        Appointment.doctor_id == doctor_id,
        Appointment.appointment_date == date,
        Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
    ).all()
    return {"booked_slots": [a.appointment_time for a in booked]}
