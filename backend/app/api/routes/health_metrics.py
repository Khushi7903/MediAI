from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.health_metric import HealthMetric, MetricType, METRIC_UNITS
from app.schemas.health_metric import HealthMetricCreate, HealthMetricResponse

router = APIRouter()


@router.post("/", response_model=HealthMetricResponse, status_code=status.HTTP_201_CREATED)
def log_metric(
    payload: HealthMetricCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can log health metrics")

    recorded = payload.recorded_at or datetime.utcnow()
    metric = HealthMetric(
        user_id=current_user.id,
        metric_type=payload.metric_type,
        value=payload.value,
        unit=METRIC_UNITS.get(payload.metric_type, ""),
        notes=payload.notes,
        recorded_at=recorded,
    )
    db.add(metric)
    db.commit()
    db.refresh(metric)
    return metric


@router.get("/", response_model=List[HealthMetricResponse])
def get_my_metrics(
    metric_type: Optional[MetricType] = Query(None),
    limit: int = Query(100, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(HealthMetric).filter(HealthMetric.user_id == current_user.id)
    if metric_type:
        query = query.filter(HealthMetric.metric_type == metric_type)
    metrics = query.order_by(HealthMetric.recorded_at.asc()).limit(limit).all()
    return metrics


@router.delete("/{metric_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_metric(
    metric_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    metric = db.query(HealthMetric).filter(HealthMetric.id == metric_id).first()
    if not metric:
        raise HTTPException(status_code=404, detail="Metric not found")
    if metric.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(metric)
    db.commit()
