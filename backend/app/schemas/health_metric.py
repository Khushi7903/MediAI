from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.models.health_metric import MetricType


class HealthMetricCreate(BaseModel):
    metric_type: MetricType
    value: float
    notes: Optional[str] = None
    recorded_at: Optional[datetime] = None


class HealthMetricResponse(BaseModel):
    id: int
    user_id: int
    metric_type: MetricType
    value: float
    unit: Optional[str]
    notes: Optional[str]
    recorded_at: datetime
    created_at: datetime

    model_config = {"from_attributes": True}
