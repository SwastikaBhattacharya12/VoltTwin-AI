import uuid
from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, ConfigDict, Field


class SimulationRequest(BaseModel):
    battery_id: uuid.UUID
    scenario_type: Literal["fast_charge", "heat_stress", "deep_discharge", "normal"]
    temperature_c: float = Field(default=25.0, ge=-20.0, le=80.0, description="Ambient temperature in Celsius")
    charge_rate_c: float = Field(default=1.0, ge=0.1, le=10.0, description="Charge rate as a C-rate multiplier")
    depth_of_discharge: float = Field(default=0.8, ge=0.1, le=1.0, description="Depth of discharge fraction (0–1)")
    duration_days: int = Field(default=30, ge=1, le=365, description="Simulation duration in days")


class SimulationResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    battery_id: uuid.UUID
    scenario_type: str
    soh_trajectory: List[dict]
    final_soh: float
    degradation_pct: float
    estimated_range_loss_pct: float
    recommendations: List[str]
    created_at: datetime
