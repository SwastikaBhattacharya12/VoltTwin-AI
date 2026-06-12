"""
features.py — Feature engineering for VoltTwin ML pipeline.

extract_features(telemetry_rows) -> pd.DataFrame
  Computes statistical features from a list of telemetry dicts.
"""

from typing import List, Dict, Any

import numpy as np
import pandas as pd


def extract_features(telemetry_rows: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Compute engineered features from a list of telemetry readings.

    Parameters
    ----------
    telemetry_rows : list of dict
        Each dict must contain at minimum the keys:
        voltage, current, temperature, soc, soh,
        power_kw, internal_resistance, cycle_count.
        Optionally: timestamp.

    Returns
    -------
    pd.DataFrame
        Single-row DataFrame with the following columns:
          mean_voltage, std_voltage,
          mean_temp, max_temp, temp_variance,
          mean_soc, min_soc,
          mean_current,
          cycle_count,
          soh,
          capacity_fade,            (100 - mean_soh)
          avg_power,
          mean_internal_resistance,
          delta_soh_rate            (SOH change per day, estimated)
    """
    if not telemetry_rows:
        # Return a zero-feature row
        return pd.DataFrame([{
            "mean_voltage": 3.7,
            "std_voltage": 0.0,
            "mean_temp": 25.0,
            "max_temp": 25.0,
            "temp_variance": 0.0,
            "mean_soc": 80.0,
            "min_soc": 80.0,
            "mean_current": 0.0,
            "cycle_count": 0,
            "soh": 100.0,
            "capacity_fade": 0.0,
            "avg_power": 0.0,
            "mean_internal_resistance": 0.05,
            "delta_soh_rate": 0.0,
        }])

    voltages = np.array([r["voltage"] for r in telemetry_rows], dtype=float)
    temperatures = np.array([r["temperature"] for r in telemetry_rows], dtype=float)
    socs = np.array([r["soc"] for r in telemetry_rows], dtype=float)
    sohs = np.array([r["soh"] for r in telemetry_rows], dtype=float)
    currents = np.array([r["current"] for r in telemetry_rows], dtype=float)
    powers = np.array([r["power_kw"] for r in telemetry_rows], dtype=float)
    resistances = np.array([r["internal_resistance"] for r in telemetry_rows], dtype=float)
    cycle_counts = np.array([r["cycle_count"] for r in telemetry_rows], dtype=float)

    # Estimate SOH change rate per day
    delta_soh_rate = 0.0
    if len(sohs) >= 2:
        # Try to use timestamps if available
        timestamps = [r.get("timestamp") for r in telemetry_rows]
        if all(ts is not None for ts in timestamps):
            try:
                ts_series = pd.to_datetime(timestamps, utc=True)
                day_span = (ts_series[-1] - ts_series[0]).total_seconds() / 86400.0
                if day_span > 0:
                    delta_soh_rate = float((sohs[-1] - sohs[0]) / day_span)
            except Exception:
                pass

        if delta_soh_rate == 0.0:
            # Fallback: assume 1 reading per hour
            day_span = len(sohs) / 24.0
            if day_span > 0:
                delta_soh_rate = float((sohs[-1] - sohs[0]) / day_span)

    features = {
        "mean_voltage": float(np.mean(voltages)),
        "std_voltage": float(np.std(voltages)),
        "mean_temp": float(np.mean(temperatures)),
        "max_temp": float(np.max(temperatures)),
        "temp_variance": float(np.var(temperatures)),
        "mean_soc": float(np.mean(socs)),
        "min_soc": float(np.min(socs)),
        "mean_current": float(np.mean(currents)),
        "cycle_count": float(np.max(cycle_counts)),
        "soh": float(np.mean(sohs)),
        "capacity_fade": float(100.0 - np.mean(sohs)),
        "avg_power": float(np.mean(powers)),
        "mean_internal_resistance": float(np.mean(resistances)),
        "delta_soh_rate": float(delta_soh_rate),
    }

    return pd.DataFrame([features])
