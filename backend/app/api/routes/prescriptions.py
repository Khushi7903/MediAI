from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.appointment import Appointment, AppointmentStatus
from app.models.prescription import Prescription
from app.schemas.prescription import PrescriptionCreate, PrescriptionUpdate, PrescriptionResponse

router = APIRouter()


@router.post("/", response_model=PrescriptionResponse, status_code=status.HTTP_201_CREATED)
def create_prescription(
    payload: PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can create prescriptions")

    appt = db.query(Appointment).filter(Appointment.id == payload.appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your appointment")
    if appt.status not in [AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED]:
        raise HTTPException(status_code=400, detail="Appointment must be confirmed or completed")

    existing = db.query(Prescription).filter(
        Prescription.appointment_id == payload.appointment_id
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Prescription already exists for this appointment. Use PUT to update.")

    rx = Prescription(
        appointment_id=payload.appointment_id,
        doctor_id=current_user.id,
        patient_id=appt.patient_id,
        diagnosis=payload.diagnosis,
        medications=payload.medications,
        instructions=payload.instructions,
        follow_up_date=payload.follow_up_date,
    )
    db.add(rx)
    db.commit()
    db.refresh(rx)
    return rx


@router.put("/{prescription_id}", response_model=PrescriptionResponse)
def update_prescription(
    prescription_id: int,
    payload: PrescriptionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can update prescriptions")

    rx = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    if rx.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rx, field, value)
    db.commit()
    db.refresh(rx)
    return rx


@router.get("/my", response_model=List[PrescriptionResponse])
def my_prescriptions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Patients get their own prescriptions; doctors get prescriptions they wrote."""
    if current_user.role == UserRole.PATIENT:
        return (
            db.query(Prescription)
            .filter(Prescription.patient_id == current_user.id)
            .order_by(Prescription.created_at.desc())
            .all()
        )
    else:
        return (
            db.query(Prescription)
            .filter(Prescription.doctor_id == current_user.id)
            .order_by(Prescription.created_at.desc())
            .all()
        )


@router.get("/appointment/{appointment_id}", response_model=PrescriptionResponse)
def get_prescription_by_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rx = db.query(Prescription).filter(
        Prescription.appointment_id == appointment_id
    ).first()
    if not rx:
        raise HTTPException(status_code=404, detail="No prescription for this appointment")

    # Only the doctor or the patient of this appointment can view
    if rx.doctor_id != current_user.id and rx.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return rx
