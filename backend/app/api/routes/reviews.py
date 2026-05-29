from typing import List, Dict
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.appointment import Appointment, AppointmentStatus
from app.models.review import Review
from app.schemas.review import ReviewCreate, ReviewResponse, DoctorRatingSummary

router = APIRouter()


@router.post("/", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can leave reviews")

    # Verify appointment belongs to patient and is completed
    appt = db.query(Appointment).filter(
        Appointment.id == payload.appointment_id,
        Appointment.patient_id == current_user.id,
        Appointment.status == AppointmentStatus.COMPLETED,
    ).first()
    if not appt:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or not yet completed",
        )

    # Prevent duplicate reviews
    existing = db.query(Review).filter(
        Review.appointment_id == payload.appointment_id
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="You have already reviewed this appointment")

    review = Review(
        appointment_id=payload.appointment_id,
        doctor_id=appt.doctor_id,
        patient_id=current_user.id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    result = ReviewResponse.model_validate(review)
    result.patient_name = current_user.full_name
    return result


@router.get("/doctor/{doctor_id}", response_model=List[ReviewResponse])
def get_doctor_reviews(
    doctor_id: int,
    db: Session = Depends(get_db),
):
    reviews = db.query(Review).filter(Review.doctor_id == doctor_id).order_by(
        Review.created_at.desc()
    ).all()
    results = []
    for r in reviews:
        item = ReviewResponse.model_validate(r)
        if r.patient:
            item.patient_name = r.patient.full_name
        results.append(item)
    return results


@router.get("/doctor/{doctor_id}/summary", response_model=DoctorRatingSummary)
def get_doctor_rating_summary(
    doctor_id: int,
    db: Session = Depends(get_db),
):
    reviews = db.query(Review).filter(Review.doctor_id == doctor_id).all()
    if not reviews:
        return DoctorRatingSummary(
            doctor_id=doctor_id,
            average_rating=0.0,
            total_reviews=0,
            rating_breakdown={1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
        )

    total = len(reviews)
    avg = sum(r.rating for r in reviews) / total
    breakdown = {i: 0 for i in range(1, 6)}
    for r in reviews:
        breakdown[r.rating] += 1

    return DoctorRatingSummary(
        doctor_id=doctor_id,
        average_rating=round(avg, 1),
        total_reviews=total,
        rating_breakdown=breakdown,
    )


@router.get("/my", response_model=List[ReviewResponse])
def get_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Patient sees their own reviews; doctor sees reviews about them."""
    if current_user.role == UserRole.PATIENT:
        reviews = db.query(Review).filter(Review.patient_id == current_user.id).all()
    else:
        reviews = db.query(Review).filter(Review.doctor_id == current_user.id).order_by(
            Review.created_at.desc()
        ).all()

    results = []
    for r in reviews:
        item = ReviewResponse.model_validate(r)
        if r.patient:
            item.patient_name = r.patient.full_name
        results.append(item)
    return results


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    if review.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(review)
    db.commit()


@router.get("/bulk-summaries")
def get_bulk_summaries(
    doctor_ids: str = Query(..., description="Comma-separated doctor IDs"),
    db: Session = Depends(get_db),
) -> Dict[str, dict]:
    """Return avg_rating and total_reviews for a list of doctor IDs."""
    try:
        ids = [int(i.strip()) for i in doctor_ids.split(",") if i.strip()]
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid doctor_ids format")

    if not ids:
        return {}

    rows = (
        db.query(Review.doctor_id, func.avg(Review.rating), func.count(Review.id))
        .filter(Review.doctor_id.in_(ids))
        .group_by(Review.doctor_id)
        .all()
    )
    return {
        str(doctor_id): {
            "average_rating": round(float(avg), 1),
            "total_reviews": count,
        }
        for doctor_id, avg, count in rows
    }
