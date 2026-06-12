"""
alert_service.py — Creates database alerts based on telemetry readings and detected anomalies.
"""

import uuid
import logging
from typing import List, Dict, Any

from sqlalchemy.orm import Session

from app.models.alert import Alert

logger = logging.getLogger(__name__)


def check_and_create_alerts(
    db: Session,
    battery_id: uuid.UUID,
    telemetry_row: Dict[str, Any],
    anomalies: List[Dict[str, Any]],
) -> List[Alert]:
    """
    Evaluate a single telemetry reading and a list of detected anomalies.
    Create and persist Alert records for any conditions that are triggered.

    Conditions checked:
      1. Temperature > 45°C          → critical alert
      2. SOC < 15%                   → warning alert
      3. SOH < 70%                   → degradation warning alert
      4. Any anomaly detected        → anomaly alert
      5. Voltage < 3.0 V             → rapid voltage drop warning

    Returns the list of newly created Alert objects.
    """
    created_alerts: List[Alert] = []

    def _create_alert(alert_type: str, severity: str, message: str) -> Alert:
        alert = Alert(
            battery_id=battery_id,
            alert_type=alert_type,
            severity=severity,
            message=message,
        )
        db.add(alert)
        created_alerts.append(alert)
        logger.info("Alert created [%s/%s]: %s", severity, alert_type, message)
        return alert

    temperature = telemetry_row.get("temperature", 25.0)
    soc = telemetry_row.get("soc", 80.0)
    soh = telemetry_row.get("soh", 100.0)
    voltage = telemetry_row.get("voltage", 3.7)

    # 1. High temperature
    if temperature > 45.0:
        _create_alert(
            alert_type="high_temperature",
            severity="critical",
            message=f"Battery temperature is critically high: {temperature:.1f}°C (threshold: 45°C). "
                    "Risk of thermal runaway. Stop charging immediately.",
        )

    # 2. Low SOC
    if soc < 15.0:
        _create_alert(
            alert_type="low_soc",
            severity="warning",
            message=f"Battery state of charge is low: {soc:.1f}%. "
                    "Please charge soon to avoid deep discharge damage.",
        )

    # 3. Low SOH (battery degradation warning)
    if soh < 70.0:
        _create_alert(
            alert_type="degradation_warning",
            severity="high",
            message=f"Battery state of health has dropped to {soh:.1f}% — below the 70% threshold. "
                    "Battery performance is significantly reduced. Consider replacement.",
        )

    # 4. Anomaly detected
    for anomaly in anomalies:
        reason = anomaly.get("reason", "unknown")
        _create_alert(
            alert_type="anomaly_detected",
            severity="medium",
            message=f"Anomalous telemetry reading detected. Reason: {reason}. "
                    "Inspect the battery and charging system.",
        )

    # 5. Voltage low (rapid voltage drop)
    if voltage < 3.0:
        _create_alert(
            alert_type="voltage_drop",
            severity="warning",
            message=f"Battery voltage is critically low: {voltage:.2f} V. "
                    "This may indicate internal cell damage or excessive discharge.",
        )

    if created_alerts:
        try:
            db.commit()
        except Exception as exc:
            logger.error("Failed to persist alerts: %s", exc)
            db.rollback()
            return []

    return created_alerts
