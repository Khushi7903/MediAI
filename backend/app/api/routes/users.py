from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.schemas.user import UserResponse, UserUpdate

router = APIRouter()


@router.get("/me", response_model=UserResponse)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserResponse)
def update_my_profile(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/doctors", response_model=List[UserResponse])
def list_doctors(
    specialization: Optional[str] = None,
    search: Optional[str] = None,
    hospital: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(User).filter(
        User.role == UserRole.DOCTOR,
        User.is_active == True,
    )
    if specialization:
        query = query.filter(User.specialization.ilike(f"%{specialization}%"))
    if hospital:
        query = query.filter(User.hospital.ilike(f"%{hospital}%"))
    if search:
        query = query.filter(
            (User.full_name.ilike(f"%{search}%")) |
            (User.specialization.ilike(f"%{search}%")) |
            (User.hospital.ilike(f"%{search}%"))
        )
    return query.order_by(User.full_name).all()


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
