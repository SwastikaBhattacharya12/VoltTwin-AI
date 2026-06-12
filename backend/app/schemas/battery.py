from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, ConfigDict


# ─────────────────────────────────────────
# Vehicle schemas
# ─────────────────────────────────────────

class VehicleCreate(BaseModel):
    make: str
    model: str
    year: Optional[int] = None
    vin: Optional[str] = None


class VehicleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    make: str
    model: str
    year: Optional[int] = None
    vin: Optional[str] = None


# ─────────────────────────────────────────
# Telemetry schemas
# ─────────────────────────────────────────

class TelemetryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    battery_id: uuid.UUID
    timestamp: datetime
    voltage: float
    current: float
    temperature: float
    soc: float
    soh: float
    power_kw: float
    internal_resistance: float
    cycle_count: int


# ─────────────────────────────────────────
# Battery schemas
# ─────────────────────────────────────────

class BatteryCreate(BaseModel):
    vehicle_id: Optional[uuid.UUID] = None  # filled in by endpoint
    chemistry: str = "NMC"
    nominal_capacity_kwh: float
    manufacture_date: Optional[datetime] = None


class BatteryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    vehicle_id: uuid.UUID
    chemistry: str
    nominal_capacity_kwh: float
    health_score: float
    soh: float
    soc: float
    status: str
    cycle_count: int
    created_at: datetime


class BatteryDetail(BatteryOut):
    latest_telemetry: Optional[TelemetryOut] = None
    vehicle: Optional[VehicleOut] = None


# ─────────────────────────────────────────
# Composite creation schema
# ─────────────────────────────────────────

class CreateBatteryWithVehicle(BaseModel):
    vehicle: VehicleCreate
    battery: BatteryCreate
