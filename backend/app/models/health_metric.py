import enum
from datetime import datetime
from sqlalchemy import Column, Integer, Float, String, Text, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from app.core.database import Base


class MetricType(str, enum.Enum):
    BP_SYSTOLIC = "bp_systolic"
    BP_DIASTOLIC = "bp_diastolic"
    HEART_RATE = "heart_rate"
    GLUCOSE = "glucose"
    WEIGHT = "weight"
    HEIGHT = "height"
    TEMPERATURE = "temperature"
    OXYGEN_SATURATION = "oxygen_saturation"
    BMI = "bmi"


METRIC_UNITS = {
    MetricType.BP_SYSTOLIC: "mmHg",
    MetricType.BP_DIASTOLIC: "mmHg",
    MetricType.HEART_RATE: "bpm",
    MetricType.GLUCOSE: "mg/dL",
    MetricType.WEIGHT: "kg",
    MetricType.HEIGHT: "cm",
    MetricType.TEMPERATURE: "°C",
    MetricType.OXYGEN_SATURATION: "%",
    MetricType.BMI: "kg/m²",
}


class HealthMetric(Base):
    __tablename__ = "health_metrics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    metric_type = Column(Enum(MetricType), nullable=False)
    value = Column(Float, nullable=False)
    unit = Column(String(20), nullable=True)
    notes = Column(Text, nullable=True)

    recorded_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id])
