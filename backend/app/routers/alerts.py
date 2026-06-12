import uuid
import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.alert import Alert
from app.models.battery import Battery, Vehicle
from app.schemas.alert import AlertOut

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/alerts", tags=["Alerts"])


def _get_user_battery_ids(db: Session, user_id: str) -> List[uuid.UUID]:
    """Return all battery IDs belonging to the current user."""
    batteries = (
        db.query(Battery.id)
        .join(Vehicle, Battery.vehicle_id == Vehicle.id)
        .filter(Vehicle.user_id == uuid.UUID(user_id))
        .all()
    )
    return [b.id for b in batteries]


# ─────────────────────────────────────────
# GET /alerts/
# ─────────────────────────────────────────
@router.get("/", response_model=List[AlertOut])
def list_alerts(
    severity: Optional[str] = Query(default=None, description="Filter by severity: low, medium, high, critical"),
    is_read: Optional[bool] = Query(default=None, description="Filter by read status"),
    limit: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Get all alerts for the current user's batteries."""
    battery_ids = _get_user_battery_ids(db, current_user)
    if not battery_ids:
        return []

    query = db.query(Alert).filter(Alert.battery_id.in_(battery_ids))

    if severity is not None:
        query = query.filter(Alert.severity == severity)
    if is_read is not None:
        query = query.filter(Alert.is_read == is_read)

    alerts = query.order_by(Alert.created_at.desc()).limit(limit).all()
    return [AlertOut.model_validate(a) for a in alerts]


# ─────────────────────────────────────────
# PATCH /alerts/{alert_id}/read
# ─────────────────────────────────────────
@router.patch("/{alert_id}/read", response_model=AlertOut)
def mark_alert_read(
    alert_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Mark an alert as read."""
    battery_ids = _get_user_battery_ids(db, current_user)
    alert = (
        db.query(Alert)
        .filter(Alert.id == alert_id, Alert.battery_id.in_(battery_ids))
        .first()
    )
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")

    alert.is_read = True
    db.commit()
    db.refresh(alert)
    return AlertOut.model_validate(alert)


# ─────────────────────────────────────────
# DELETE /alerts/{alert_id}
# ─────────────────────────────────────────
@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Dismiss / permanently delete an alert."""
    battery_ids = _get_user_battery_ids(db, current_user)
    alert = (
        db.query(Alert)
        .filter(Alert.id == alert_id, Alert.battery_id.in_(battery_ids))
        .first()
    )
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")

    db.delete(alert)
    db.commit()
    return None
