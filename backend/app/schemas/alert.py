import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    battery_id: uuid.UUID
    alert_type: str
    severity: str
    message: str
    is_read: bool
    created_at: datetime
