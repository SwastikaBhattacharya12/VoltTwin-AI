"""
twin_service.py — Digital twin service for VoltTwin.

Provides:
  - seed_telemetry(db, battery_id, days) -> None
  - get_twin_state(db, battery_id) -> dict
"""

import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import Dict, Any

from sqlalchemy.orm import Session

from app.models.battery import Battery, Telemetry

logger = logging.getLogger(__name__)


def seed_telemetry(db: Session, battery_id: uuid.UUID, days: int = 30) -> None:
    """
    Seed the database with `days` days of synthetic telemetry for the given battery.

    Each day generates readings_per_day=24 hourly readings.
    Readings are timestamped backwards from now.
    """
    from ml.synthetic_data import generate_telemetry_series

    battery = db.query(Battery).filter(Battery.id == battery_id).first()
    if not battery:
        logger.error("seed_telemetry: battery %s not found.", battery_id)
        return

    readings_per_day = 24
    total_readings = days * readings_per_day

    series = generate_telemetry_series(
        battery_chemistry=battery.chemistry,
        initial_soh=battery.soh,
        days=days,
        readings_per_day=readings_per_day,
    )

    # Timestamps: evenly distributed over the past `days` days
    now = datetime.now(timezone.utc)
    start_time = now - timedelta(days=days)
    interval = timedelta(days=days) / max(len(series), 1)

    records = []
    for i, reading in enumerate(series):
        ts = start_time + interval * i
        record = Telemetry(
            battery_id=battery_id,
            timestamp=ts,
            voltage=reading["voltage"],
            current=reading["current"],
            temperature=reading["temperature"],
            soc=reading["soc"],
            soh=reading["soh"],
            power_kw=reading["power_kw"],
            internal_resistance=reading["internal_resistance"],
            cycle_count=reading["cycle_count"],
        )
        records.append(record)

    try:
        db.bulk_save_objects(records)

        # Update battery with the last reading's values
        if series:
            last = series[-1]
            battery.soh = last["soh"]
            battery.soc = last["soc"]
            battery.cycle_count = last["cycle_count"]

        db.commit()
        logger.info("Seeded %d telemetry records for battery %s.", len(records), battery_id)
    except Exception as exc:
        logger.error("Failed to seed telemetry for battery %s: %s", battery_id, exc)
        db.rollback()
        raise


def get_twin_state(db: Session, battery_id: uuid.UUID) -> Dict[str, Any]:
    """
    Return the current state of the digital twin for a battery.

    Includes:
      - latest telemetry reading
      - battery metadata (soh, soc, health_score, cycle_count, status)
      - summary statistics from the last 24 hours of telemetry
    """
    from datetime import timedelta
    from app.services.ml_service import compute_health_score

    battery = db.query(Battery).filter(Battery.id == battery_id).first()
    if not battery:
        return {}

    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    recent_telemetry = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery_id, Telemetry.timestamp >= cutoff)
        .order_by(Telemetry.timestamp.asc())
        .all()
    )

    latest = (
        db.query(Telemetry)
        .filter(Telemetry.battery_id == battery_id)
        .order_by(Telemetry.timestamp.desc())
        .first()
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
        for t in recent_telemetry
    ]

    health_score = compute_health_score(telemetry_rows) if telemetry_rows else battery.health_score

    state: Dict[str, Any] = {
        "battery_id": str(battery_id),
        "soh": battery.soh,
        "soc": battery.soc,
        "health_score": health_score,
        "cycle_count": battery.cycle_count,
        "status": battery.status,
        "chemistry": battery.chemistry,
        "nominal_capacity_kwh": battery.nominal_capacity_kwh,
        "latest_reading": None,
        "last_24h_summary": None,
    }

    if latest:
        state["latest_reading"] = {
            "timestamp": latest.timestamp.isoformat(),
            "voltage": latest.voltage,
            "current": latest.current,
            "temperature": latest.temperature,
            "soc": latest.soc,
            "soh": latest.soh,
            "power_kw": latest.power_kw,
            "internal_resistance": latest.internal_resistance,
            "cycle_count": latest.cycle_count,
        }

    if telemetry_rows:
        temps = [r["temperature"] for r in telemetry_rows]
        socs = [r["soc"] for r in telemetry_rows]
        state["last_24h_summary"] = {
            "reading_count": len(telemetry_rows),
            "mean_temperature": round(sum(temps) / len(temps), 2),
            "max_temperature": round(max(temps), 2),
            "min_soc": round(min(socs), 2),
            "mean_soc": round(sum(socs) / len(socs), 2),
        }

    return state
