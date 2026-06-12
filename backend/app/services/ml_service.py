"""
ml_service.py — High-level ML service that wraps the ml module.

Provides:
  - compute_health_score(telemetry_rows) -> float
  - run_prediction(battery, telemetry_rows) -> dict
  - detect_anomalies(telemetry_rows) -> list[dict]
  - run_simulation(request, battery) -> dict
"""

import logging
import math
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# Lazy-load models to avoid import-time side-effects during startup
_xgb_model = None
_iso_model = None


def _get_models():
    global _xgb_model, _iso_model
    if _xgb_model is None or _iso_model is None:
        from ml.train import load_or_train_models
        _xgb_model, _iso_model = load_or_train_models()
    return _xgb_model, _iso_model


# ─────────────────────────────────────────
# compute_health_score
# ─────────────────────────────────────────

def compute_health_score(telemetry_rows: List[Dict[str, Any]]) -> float:
    """
    Compute a composite health score in the range [0, 100].

    Formula:
      health = SOH_component * 0.5 + temp_component * 0.2 + cycle_component * 0.3

    Where:
      SOH_component     = mean SOH across readings
      temp_component    = 100 - temp_penalty  (penalty: 2 pts per °C above 40°C)
      cycle_component   = max(0, 100 - cycle_count / 50)  (drops 1 pt per 50 cycles)
    """
    if not telemetry_rows:
        return 100.0

    mean_soh = sum(r["soh"] for r in telemetry_rows) / len(telemetry_rows)
    mean_temp = sum(r["temperature"] for r in telemetry_rows) / len(telemetry_rows)
    max_cycles = max(r["cycle_count"] for r in telemetry_rows)

    temp_penalty = max(0.0, (mean_temp - 40.0) * 2.0)
    temp_component = max(0.0, 100.0 - temp_penalty)

    cycle_component = max(0.0, 100.0 - max_cycles / 50.0)

    health = mean_soh * 0.5 + temp_component * 0.2 + cycle_component * 0.3
    return round(min(100.0, max(0.0, health)), 2)


# ─────────────────────────────────────────
# run_prediction
# ─────────────────────────────────────────

def run_prediction(battery, telemetry_rows: List[Dict[str, Any]]) -> dict:
    """
    Run XGBoost SOH trajectory prediction for the battery.

    Returns a dict with keys:
      predicted_soh_30d, predicted_soh_90d, predicted_soh_180d, rul_days, confidence
    """
    from ml.features import extract_features
    from ml.predict import predict_soh_trajectory

    xgb_model, _ = _get_models()

    features_df = extract_features(telemetry_rows)
    result = predict_soh_trajectory(features_df, xgb_model)
    return result


# ─────────────────────────────────────────
# detect_anomalies
# ─────────────────────────────────────────

def detect_anomalies(telemetry_rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Detect anomalous telemetry readings using the Isolation Forest model and
    threshold-based heuristics.

    Returns a list of dicts, one per anomalous reading:
      {index, reason, reading}
    """
    from ml.features import extract_features
    from ml.predict import detect_anomalies_batch

    if not telemetry_rows:
        return []

    _, iso_model = _get_models()

    try:
        features_df = extract_features(telemetry_rows)
        flags = detect_anomalies_batch(telemetry_rows, iso_model)
    except Exception as exc:
        logger.warning("Anomaly detection via model failed: %s; falling back to heuristics.", exc)
        flags = [False] * len(telemetry_rows)

    anomalies = []
    for i, (row, is_anomalous) in enumerate(zip(telemetry_rows, flags)):
        reasons = []

        # Threshold-based heuristics always run
        if row.get("temperature", 0) > 55:
            reasons.append("temperature_critical")
        if row.get("voltage", 4.0) < 2.8:
            reasons.append("voltage_critically_low")
        if row.get("soc", 50) < 5:
            reasons.append("soc_critically_low")
        if row.get("internal_resistance", 0) > 0.3:
            reasons.append("internal_resistance_high")

        if is_anomalous and not reasons:
            reasons.append("statistical_anomaly")

        if reasons:
            anomalies.append({
                "index": i,
                "reason": ", ".join(reasons),
                "reading": row,
            })

    return anomalies


# ─────────────────────────────────────────
# run_simulation
# ─────────────────────────────────────────

def run_simulation(request, battery) -> dict:
    """
    Simulate SOH degradation trajectory for the requested scenario.

    Scenario degradation rates (per full cycle equivalent per day):
      normal:         0.003% SOH per cycle
      fast_charge:    multiplied by charge_rate_c * 1.5
      heat_stress:    extra 0.01% per °C above 35°C
      deep_discharge: multiplied by DoD * 2.0

    Returns a dict with:
      soh_trajectory, final_soh, degradation_pct,
      estimated_range_loss_pct, recommendations
    """
    scenario = request.scenario_type
    temp_c = request.temperature_c
    charge_rate_c = request.charge_rate_c
    dod = request.depth_of_discharge
    days = request.duration_days

    initial_soh = battery.soh
    current_soh = initial_soh

    # Base degradation per day (in SOH percentage points)
    base_degradation_per_day = 0.003 * charge_rate_c * dod

    # Scenario-specific multipliers
    if scenario == "fast_charge":
        multiplier = charge_rate_c * 1.5
    elif scenario == "heat_stress":
        temp_extra = max(0.0, temp_c - 35.0) * 0.01
        multiplier = 1.0 + temp_extra * 10
    elif scenario == "deep_discharge":
        multiplier = dod * 2.0
    else:  # normal
        multiplier = 1.0

    degradation_per_day = base_degradation_per_day * multiplier

    trajectory = []
    for day in range(days + 1):
        soh_today = max(0.0, current_soh - degradation_per_day * day)
        trajectory.append({
            "day": day,
            "soh": round(soh_today, 3),
        })

    final_soh = trajectory[-1]["soh"]
    degradation_pct = round(initial_soh - final_soh, 3)
    # Range loss is proportional to SOH loss
    estimated_range_loss_pct = round((degradation_pct / max(initial_soh, 1)) * 100, 2)

    # Generate actionable recommendations
    recommendations = _generate_recommendations(
        scenario=scenario,
        temp_c=temp_c,
        charge_rate_c=charge_rate_c,
        dod=dod,
        degradation_pct=degradation_pct,
        final_soh=final_soh,
    )

    return {
        "soh_trajectory": trajectory,
        "final_soh": final_soh,
        "degradation_pct": degradation_pct,
        "estimated_range_loss_pct": estimated_range_loss_pct,
        "recommendations": recommendations,
    }


def _generate_recommendations(
    scenario: str,
    temp_c: float,
    charge_rate_c: float,
    dod: float,
    degradation_pct: float,
    final_soh: float,
) -> List[str]:
    recs = []

    if charge_rate_c > 2.0:
        recs.append("Reduce charging rate below 2C to extend battery longevity.")
    if temp_c > 40.0:
        recs.append("Avoid operating or charging above 40°C — high temperatures accelerate degradation.")
    if dod > 0.85:
        recs.append("Limit depth of discharge to 80–85% to preserve cycle life.")
    if final_soh < 80.0:
        recs.append("Battery SOH is approaching end-of-life threshold (80%). Consider replacement planning.")
    if scenario == "heat_stress":
        recs.append("Ensure adequate thermal management and avoid parking in direct sunlight.")
    if scenario == "fast_charge":
        recs.append("Use fast charging only when necessary; prefer overnight slow charging.")
    if scenario == "deep_discharge":
        recs.append("Avoid letting the battery drop below 15% SOC to minimize lithium plating risk.")
    if degradation_pct > 5.0:
        recs.append("Projected degradation is high — review usage patterns to extend battery life.")

    if not recs:
        recs.append("Battery is operating within optimal parameters. Continue current usage pattern.")

    return recs
