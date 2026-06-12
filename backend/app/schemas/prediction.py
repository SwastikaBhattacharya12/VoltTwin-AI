import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    battery_id: uuid.UUID
    predicted_at: datetime
    predicted_soh_30d: float
    predicted_soh_90d: float
    predicted_soh_180d: float
    rul_days: int
    confidence: float
    model_version: str
