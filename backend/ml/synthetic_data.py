"""
synthetic_data.py — Generate realistic battery telemetry time series.

Each reading includes:
  timestamp, voltage, current, temperature, soc, soh,
  power_kw, internal_resistance, cycle_count
"""

import math
import random
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any

import numpy as np

# Chemistry-specific voltage ranges (V_min, V_max, V_nominal)
CHEMISTRY_VOLTAGE = {
    "NMC": (3.0, 4.2, 3.7),
    "LFP": (2.5, 3.65, 3.2),
    "NCA": (3.0, 4.2, 3.65),
}

# Base degradation per cycle (SOH percentage points)
SOH_DEGRADATION_PER_CYCLE = 0.003  # 0.003% per full cycle


def _voltage_from_soc(soc: float, v_min: float, v_max: float) -> float:
    """Map SOC (0–100) to a voltage using a simple nonlinear curve."""
    # Normalise SOC to [0, 1]
    s = max(0.0, min(1.0, soc / 100.0))
    # Nonlinear: slow rise at low SOC, fast rise at high SOC
    v = v_min + (v_max - v_min) * (s ** 0.8)
    return v


def generate_telemetry_series(
    battery_chemistry: str = "NMC",
    initial_soh: float = 100.0,
    days: int = 30,
    readings_per_day: int = 24,
) -> List[Dict[str, Any]]:
    """
    Generate a synthetic telemetry time series for a battery.

    Parameters
    ----------
    battery_chemistry : str
        One of 'NMC', 'LFP', 'NCA'. Defaults to 'NMC'.
    initial_soh : float
        Starting state of health (%). Defaults to 100.
    days : int
        Number of days to simulate. Defaults to 30.
    readings_per_day : int
        Number of readings per day. Defaults to 24 (hourly).

    Returns
    -------
    List[dict]
        List of telemetry dicts sorted by timestamp ascending.
    """
    chemistry = battery_chemistry.upper()
    if chemistry not in CHEMISTRY_VOLTAGE:
        chemistry = "NMC"

    v_min, v_max, v_nom = CHEMISTRY_VOLTAGE[chemistry]

    rng = np.random.default_rng(seed=None)

    total_readings = days * readings_per_day
    now = datetime.now(timezone.utc)
    start_time = now - timedelta(days=days)

    # Initialise state
    soh = float(initial_soh)
    soc = rng.uniform(60.0, 90.0)  # start with a reasonable SOC
    cycle_count = 0
    soc_direction = -1.0  # discharging initially
    cycle_progress = 0.0  # tracks fraction of cycle completed

    results = []

    for i in range(total_readings):
        # Time
        ts = start_time + timedelta(seconds=(days * 86400 / total_readings) * i)

        # Temperature: base 25°C with daily sinusoidal variation + noise
        hour_of_day = (ts.hour + ts.minute / 60.0)
        temp_base = 25.0 + 8.0 * math.sin((hour_of_day - 6) * math.pi / 12.0)
        temperature = float(temp_base + rng.normal(0, 1.5))
        temperature = max(10.0, min(50.0, temperature))

        # SOC evolves: discharge then charge in cycles
        soc_delta = soc_direction * rng.uniform(0.5, 1.5)  # % per reading
        soc = float(np.clip(soc + soc_delta, 5.0, 100.0))

        # Reverse direction at extremes
        if soc <= 10.0:
            soc_direction = 1.0  # start charging
            cycle_progress += 0.5  # half cycle done (discharge complete)
        elif soc >= 95.0:
            soc_direction = -1.0  # start discharging
            cycle_progress += 0.5  # full cycle when also charged back up

        # Increment cycle count when a full cycle is completed
        full_cycles = int(cycle_progress)
        cycle_count += max(0, full_cycles - (cycle_count > 0 and int(cycle_progress - 0.5)))

        # SOH degrades with each cycle
        soh_loss = SOH_DEGRADATION_PER_CYCLE * cycle_progress
        soh = max(60.0, initial_soh - soh_loss)

        # Temperature effect: extra SOH degradation at high temp
        if temperature > 40.0:
            soh = max(60.0, soh - (temperature - 40.0) * 0.0005)

        # Voltage from SOC + noise
        voltage_clean = _voltage_from_soc(soc, v_min, v_max)
        voltage = float(voltage_clean + rng.normal(0, 0.02))
        voltage = round(max(v_min - 0.1, min(v_max + 0.05, voltage)), 4)

        # Current: positive = charging, negative = discharging
        if soc_direction > 0:
            current = float(rng.uniform(5.0, 50.0))   # charging
        else:
            current = float(-rng.uniform(5.0, 80.0))  # discharging

        # Power
        power_kw = round(voltage * current / 1000.0, 4)

        # Internal resistance grows with degradation and temperature
        base_resistance = 0.05 + (100.0 - soh) / 1000.0
        temp_factor = 1.0 + max(0.0, temperature - 25.0) * 0.003
        internal_resistance = float(base_resistance * temp_factor + rng.normal(0, 0.002))
        internal_resistance = round(max(0.01, internal_resistance), 5)

        results.append({
            "timestamp": ts,
            "voltage": round(voltage, 4),
            "current": round(current, 4),
            "temperature": round(temperature, 2),
            "soc": round(soc, 2),
            "soh": round(soh, 4),
            "power_kw": round(power_kw, 4),
            "internal_resistance": internal_resistance,
            "cycle_count": int(cycle_count),
        })

    return results
