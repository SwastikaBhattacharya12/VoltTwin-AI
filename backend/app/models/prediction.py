import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Float, DateTime, ForeignKey, String, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def _now():
    return datetime.now(timezone.utc)


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    battery_id = Column(UUID(as_uuid=True), ForeignKey("batteries.id", ondelete="CASCADE"), nullable=False)
    predicted_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    predicted_soh_30d = Column(Float, nullable=False)
    predicted_soh_90d = Column(Float, nullable=False)
    predicted_soh_180d = Column(Float, nullable=False)
    rul_days = Column(Integer, nullable=False)
    confidence = Column(Float, nullable=False)
    model_version = Column(String(20), nullable=False, default="v1.0")

    # Relationships
    battery = relationship("Battery", back_populates="predictions")
