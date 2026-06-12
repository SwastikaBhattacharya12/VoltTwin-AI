import uuid
import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.battery import Battery, Vehicle, UserProfile, Telemetry
from app.schemas.battery import (
    BatteryOut,
    BatteryDetail,
    CreateBatteryWithVehicle,
    TelemetryOut,
    VehicleOut,
)
from app.services.ml_service import compute_health_score, run_prediction
from app.services.twin_service import seed_telemetry
from app.services.alert_service import check_and_create_alerts
from app.models.prediction import Prediction

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/batteries", tags=["Batteries"])


def _get_or_create_profile(db: Session, user_id: str) -> UserProfile:
    """Return UserProfile for user_id, creating one if it doesn't exist."""
    profile = db.query(UserProfile).filter(UserProfile.id == uuid.UUID(user_id)).first()
    if not profile:
        profile = UserProfile(id=uuid.UUID(user_id))
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _assert_battery_owned(db: Session, battery_id: uuid.UUID, user_id: str) -> Battery:
    """Return Battery if it belongs to the current user, else 404."""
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
# GET /batteries/
# ─────────────────────────────────────────
@router.get("/", response_model=List[BatteryDetail])
def list_batteries(
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """List all batteries belonging to the current user, including vehicle info."""
    batteries = (
        db.query(Battery)
        .join(Vehicle, Battery.vehicle_id == Vehicle.id)
        .filter(Vehicle.user_id == uuid.UUID(current_user))
        .all()
    )

    results = []
    for battery in batteries:
        latest = (
            db.query(Telemetry)
            .filter(Telemetry.battery_id == battery.id)
            .order_by(Telemetry.timestamp.desc())
            .first()
        )
        detail = BatteryDetail(
            id=battery.id,
            vehicle_id=battery.vehicle_id,
            chemistry=battery.chemistry,
            nominal_capacity_kwh=battery.nominal_capacity_kwh,
            health_score=battery.health_score,
            soh=battery.soh,
            soc=battery.soc,
            status=battery.status,
            cycle_count=battery.cycle_count,
            created_at=battery.created_at,
            vehicle=VehicleOut.model_validate(battery.vehicle),
            latest_telemetry=TelemetryOut.model_validate(latest) if latest else None,
        )
        results.append(detail)
    return results


# ─────────────────────────────────────────
# POST /batteries/
# ─────────────────────────────────────────
@router.post("/", response_model=BatteryDetail, status_code=status.HTTP_201_CREATED)
def create_battery(
    payload: CreateBatteryWithVehicle,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """
    Create a vehicle and battery together, seed 30 days of synthetic telemetry,
    run an initial ML prediction, and return the battery detail.
    """
    profile = _get_or_create_profile(db, current_user)

    # Create Vehicle
    vehicle = Vehicle(
        user_id=profile.id,
        make=payload.vehicle.make,
        model=payload.vehicle.model,
        year=payload.vehicle.year,
        vin=payload.vehicle.vin,
    )
    db.add(vehicle)
    db.flush()  # get vehicle.id without committing

    # Create Battery
    battery = Battery(
        vehicle_id=vehicle.id,
        chemistry=payload.battery.chemistry,
        nominal_capacity_kwh=payload.battery.nominal_capacity_kwh,
        manufacture_date=payload.battery.manufacture_date,
    )
    db.add(battery)
    db.flush()

    db.commit()
    db.refresh(battery)

    # Seed 30 days of synthetic telemetry
    try:
        seed_telemetry(db, battery.id, days=30)
    except Exception as exc:
        logger.error("Failed to seed telemetry for battery %s: %s", battery.id, exc)

    # Run initial prediction
    try:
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
            for t in db.query(Telemetry).filter(Telemetry.battery_id == battery.id).all()
        ]

        health = compute_health_score(telemetry_rows)
        pred_result = run_prediction(battery, telemetry_rows)

        # Persist prediction
        prediction = Prediction(
            battery_id=battery.id,
            predicted_soh_30d=pred_result["predicted_soh_30d"],
            predicted_soh_90d=pred_result["predicted_soh_90d"],
            predicted_soh_180d=pred_result["predicted_soh_180d"],
            rul_days=pred_result["rul_days"],
            confidence=pred_result["confidence"],
        )
        db.add(prediction)

        # Update battery health
        battery.health_score = health
        battery.soh = telemetry_rows[-1]["soh"] if telemetry_rows else battery.soh
        db.commit()
        db.refresh(battery)
    except Exception as exc:
        logger.error("Initial prediction failed for battery %s: %s", battery.id, exc)
        db.rollback()

    db.refresh(battery)
    latest = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery.id)
        .order_by(Telemetry.timestamp.desc())
        .first()
    )

    return BatteryDetail(
        id=battery.id,
        vehicle_id=battery.vehicle_id,
        chemistry=battery.chemistry,
        nominal_capacity_kwh=battery.nominal_capacity_kwh,
        health_score=battery.health_score,
        soh=battery.soh,
        soc=battery.soc,
        status=battery.status,
        cycle_count=battery.cycle_count,
        created_at=battery.created_at,
        vehicle=VehicleOut.model_validate(battery.vehicle),
        latest_telemetry=TelemetryOut.model_validate(latest) if latest else None,
    )


# ─────────────────────────────────────────
# GET /batteries/{battery_id}
# ─────────────────────────────────────────
@router.get("/{battery_id}", response_model=BatteryDetail)
def get_battery(
    battery_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Get battery detail with latest 24h telemetry."""
    battery = _assert_battery_owned(db, battery_id, current_user)

    from datetime import datetime, timezone, timedelta
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)

    latest = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery.id, Telemetry.timestamp >= cutoff)
        .order_by(Telemetry.timestamp.desc())
        .first()
    )
    # If no recent telemetry, grab the absolute latest
    if not latest:
        latest = (
            db.query(Telemetry)
            .filter(Telemetry.battery_id == battery.id)
            .order_by(Telemetry.timestamp.desc())
            .first()
        )

    return BatteryDetail(
        id=battery.id,
        vehicle_id=battery.vehicle_id,
        chemistry=battery.chemistry,
        nominal_capacity_kwh=battery.nominal_capacity_kwh,
        health_score=battery.health_score,
        soh=battery.soh,
        soc=battery.soc,
        status=battery.status,
        cycle_count=battery.cycle_count,
        created_at=battery.created_at,
        vehicle=VehicleOut.model_validate(battery.vehicle),
        latest_telemetry=TelemetryOut.model_validate(latest) if latest else None,
    )


# ─────────────────────────────────────────
# PATCH /batteries/{battery_id}
# ─────────────────────────────────────────
@router.patch("/{battery_id}", response_model=BatteryOut)
def update_battery(
    battery_id: uuid.UUID,
    updates: dict,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Update battery status or metadata fields."""
    battery = _assert_battery_owned(db, battery_id, current_user)

    allowed_fields = {"status", "chemistry", "nominal_capacity_kwh", "soc"}
    for field, value in updates.items():
        if field in allowed_fields:
            setattr(battery, field, value)

    db.commit()
    db.refresh(battery)
    return BatteryOut.model_validate(battery)


# ─────────────────────────────────────────
# DELETE /batteries/{battery_id}
# ─────────────────────────────────────────
@router.delete("/{battery_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_battery(
    battery_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """Delete a battery and all associated data."""
    battery = _assert_battery_owned(db, battery_id, current_user)
    db.delete(battery)
    db.commit()
    return None
