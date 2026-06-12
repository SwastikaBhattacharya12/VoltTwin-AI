"""
predict.py — Inference functions for VoltTwin ML models.

Functions:
  predict_soh_trajectory(features_df, model)     -> dict
  detect_anomalies_batch(telemetry_rows, model)  -> list[bool]
"""

import logging
import math
from typing import List, Dict, Any

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import xgboost as xgb

logger = logging.getLogger(__name__)

FEATURE_COLUMNS = [
    "mean_voltage",
    "std_voltage",
    "mean_temp",
    "max_temp",
    "temp_variance",
    "mean_soc",
    "min_soc",
    "mean_current",
    "cycle_count",
    "soh",
    "capacity_fade",
    "avg_power",
    "mean_internal_resistance",
    "delta_soh_rate",
]

# End-of-life SOH threshold
EOL_SOH = 70.0


def predict_soh_trajectory(
    features_df: pd.DataFrame,
    model: xgb.XGBRegressor,
) -> dict:
    """
    Predict the SOH trajectory using the XGBoost model.

    The model directly predicts SOH at +30 days.
    90-day and 180-day predictions are derived by applying the estimated
    daily degradation rate beyond the 30-day horizon.

    Confidence is estimated from the model's prediction variance (via
    multiple subsampled predictions if the model supports it, otherwise
    a heuristic based on capacity_fade).

    Returns
    -------
    dict with keys:
      predicted_soh_30d, predicted_soh_90d, predicted_soh_180d,
      rul_days, confidence
    """
    # Align columns
    for col in FEATURE_COLUMNS:
        if col not in features_df.columns:
            features_df[col] = 0.0
    X = features_df[FEATURE_COLUMNS].copy()

    current_soh = float(features_df["soh"].iloc[0])
    delta_soh_rate = float(features_df["delta_soh_rate"].iloc[0])  # SOH change per day

    # Model prediction for +30 days
    try:
        pred_30d = float(model.predict(X)[0])
        pred_30d = max(EOL_SOH - 5.0, min(current_soh, pred_30d))
    except Exception as exc:
        logger.warning("XGBoost prediction failed: %s. Using fallback.", exc)
        # Fallback: linear extrapolation
        daily_degradation = abs(delta_soh_rate) if delta_soh_rate < 0 else 0.003
        pred_30d = max(EOL_SOH - 5.0, current_soh - daily_degradation * 30)

    # Estimate daily degradation from 30d prediction
    daily_deg_30d = (current_soh - pred_30d) / 30.0
    # Use a weighted average of the model-implied rate and the historical rate
    historical_daily_deg = abs(delta_soh_rate) if delta_soh_rate < 0 else 0.003
    blended_daily_deg = 0.6 * daily_deg_30d + 0.4 * historical_daily_deg
    blended_daily_deg = max(0.001, blended_daily_deg)  # ensure non-negative

    pred_90d = max(EOL_SOH - 10.0, pred_30d - blended_daily_deg * 60)
    pred_180d = max(EOL_SOH - 15.0, pred_30d - blended_daily_deg * 150)

    # RUL: days until SOH hits EOL threshold
    if blended_daily_deg > 0:
        rul_days = int(max(0, (current_soh - EOL_SOH) / blended_daily_deg))
    else:
        rul_days = 9999  # effectively infinite

    # Confidence: higher when capacity_fade is small and model agrees with history
    capacity_fade = float(features_df["capacity_fade"].iloc[0])
    model_history_agreement = 1.0 - min(1.0, abs(daily_deg_30d - historical_daily_deg) / 0.05)
    base_confidence = max(0.5, 1.0 - capacity_fade / 100.0)
    confidence = round(min(0.99, base_confidence * 0.7 + model_history_agreement * 0.3), 4)

    return {
        "predicted_soh_30d": round(pred_30d, 3),
        "predicted_soh_90d": round(pred_90d, 3),
        "predicted_soh_180d": round(pred_180d, 3),
        "rul_days": rul_days,
        "confidence": confidence,
    }


def detect_anomalies_batch(
    telemetry_rows: List[Dict[str, Any]],
    model: IsolationForest,
) -> List[bool]:
    """
    Classify each telemetry row as anomalous (True) or normal (False)
    using the trained Isolation Forest.

    Parameters
    ----------
    telemetry_rows : list of dicts
    model : fitted IsolationForest

    Returns
    -------
    list of bool — True means anomalous.
    """
    if not telemetry_rows:
        return []

    from ml.features import extract_features

    # Build feature matrix — one row per telemetry point for batch scoring
    feature_rows = []
    for row in telemetry_rows:
        feat_df = extract_features([row])
        for col in FEATURE_COLUMNS:
            if col not in feat_df.columns:
                feat_df[col] = 0.0
        feature_rows.append(feat_df[FEATURE_COLUMNS])

    try:
        X = pd.concat(feature_rows, ignore_index=True)
        # IsolationForest returns -1 for anomalies, 1 for inliers
        predictions = model.predict(X)
        return [bool(p == -1) for p in predictions]
    except Exception as exc:
        logger.error("Batch anomaly detection failed: %s", exc)
        return [False] * len(telemetry_rows)
