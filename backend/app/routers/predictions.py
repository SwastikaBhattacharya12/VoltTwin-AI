import uuid
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.battery import Battery, Vehicle, Telemetry
from app.models.prediction import Prediction
from app.schemas.prediction import PredictionOut
from app.services.ml_service import run_prediction, compute_health_score

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predictions", tags=["Predictions"])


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
# GET /predictions/{battery_id}
# ─────────────────────────────────────────
@router.get("/{battery_id}", response_model=PredictionOut)
def get_latest_prediction(
    battery_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Retrieve the most recent ML prediction for a battery."""
    _get_battery_for_user(db, battery_id, current_user)

    prediction = (
        db.query(Prediction)
        .filter(Prediction.battery_id == battery_id)
        .order_by(Prediction.predicted_at.desc())
        .first()
    )
    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No predictions found for this battery. Run /predictions/{battery_id}/run first.",
        )
    return PredictionOut.model_validate(prediction)


# ─────────────────────────────────────────
# POST /predictions/{battery_id}/run
# ─────────────────────────────────────────
@router.post("/{battery_id}/run", response_model=PredictionOut, status_code=status.HTTP_201_CREATED)
def run_fresh_prediction(
    battery_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Run a fresh ML prediction using the latest telemetry data and store the result."""
    battery = _get_battery_for_user(db, battery_id, current_user)

    telemetry_records = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery_id)
        .order_by(Telemetry.timestamp.desc())
        .limit(500)
        .all()
    )

    if not telemetry_records:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No telemetry data available for prediction. Seed telemetry first.",
        )

    telemetry_rows = [
        {
            "voltage": t.voltage,
            "current": t.current,
            "temperature": t.temperature,
            "soc": t.soc,
            "soh": t.soh,
            "power_kw": t.power_kw,
            "internal_resistance": t.internal_resistance,
            "cycle_count": t.cycle_count,
            "timestamp": t.timestamp,
        }
        for t in reversed(telemetry_records)  # oldest first
    ]

    pred_result = run_prediction(battery, telemetry_rows)
    health = compute_health_score(telemetry_rows)

    prediction = Prediction(
        battery_id=battery.id,
        predicted_soh_30d=pred_result["predicted_soh_30d"],
        predicted_soh_90d=pred_result["predicted_soh_90d"],
        predicted_soh_180d=pred_result["predicted_soh_180d"],
        rul_days=pred_result["rul_days"],
        confidence=pred_result["confidence"],
    )
    db.add(prediction)

    # Update battery health score
    battery.health_score = health
    db.commit()
    db.refresh(prediction)

    return PredictionOut.model_validate(prediction)
