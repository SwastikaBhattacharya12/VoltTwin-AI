import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.battery import Battery, Vehicle, Telemetry
from app.schemas.battery import TelemetryOut
from app.services.alert_service import check_and_create_alerts
from app.services.ml_service import detect_anomalies
from ml.synthetic_data import generate_telemetry_series

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/telemetry", tags=["Telemetry"])


def _get_battery_for_user(db: Session, battery_id: uuid.UUID, user_id: str) -> Battery:
    battery = (
        db.query(Battery)
        .join(Vehicle, Battery.vehicle_id == Vehicle.id)
        .filter(Battery.id == battery_id, Vehicle.user_id == uuid.UUID(user_id))
        .first()
    )
    if not battery:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Battery not found.")
    return battery


# ─────────────────────────────────────────
# GET /telemetry/{battery_id}
# ─────────────────────────────────────────
@router.get("/{battery_id}", response_model=List[TelemetryOut])
def get_telemetry(
    battery_id: uuid.UUID,
    hours: int = Query(default=24, ge=1, le=8760, description="How many hours of history to return"),
    limit: int = Query(default=200, ge=1, le=2000, description="Maximum number of records"),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Return historical telemetry sorted ascending by timestamp."""
    _get_battery_for_user(db, battery_id, current_user)

    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    records = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery_id, Telemetry.timestamp >= cutoff)
        .order_by(Telemetry.timestamp.asc())
        .limit(limit)
        .all()
    )
    return [TelemetryOut.model_validate(r) for r in records]


# ─────────────────────────────────────────
# POST /telemetry/{battery_id}/simulate
# ─────────────────────────────────────────
@router.post("/{battery_id}/simulate", response_model=TelemetryOut, status_code=status.HTTP_201_CREATED)
def simulate_telemetry(
    battery_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Generate one new synthetic telemetry reading and append it to the database."""
    battery = _get_battery_for_user(db, battery_id, current_user)

    # Generate a single reading continuing from the battery's current state
    series = generate_telemetry_series(
        battery_chemistry=battery.chemistry,
        initial_soh=battery.soh,
        days=1,
        readings_per_day=1,
    )
    if not series:
        raise HTTPException(status_code=500, detail="Failed to generate synthetic telemetry.")

    reading = series[0]
    reading["timestamp"] = datetime.now(timezone.utc)

    record = Telemetry(
        battery_id=battery.id,
        timestamp=reading["timestamp"],
        voltage=reading["voltage"],
        current=reading["current"],
        temperature=reading["temperature"],
        soc=reading["soc"],
        soh=reading["soh"],
        power_kw=reading["power_kw"],
        internal_resistance=reading["internal_resistance"],
        cycle_count=reading["cycle_count"],
    )
    db.add(record)

    # Update battery's live soc/soh
    battery.soc = reading["soc"]
    battery.soh = reading["soh"]
    battery.cycle_count = reading["cycle_count"]

    db.commit()
    db.refresh(record)

    # Check and create alerts based on this new reading
    try:
        anomalies = detect_anomalies([reading])
        check_and_create_alerts(db, battery.id, reading, anomalies)
    except Exception as exc:
        logger.warning("Alert check failed: %s", exc)

    return TelemetryOut.model_validate(record)
