import uuid
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.battery import Battery, Vehicle
from app.models.simulation import Simulation
from app.schemas.simulation import SimulationRequest, SimulationResult
from app.services.ml_service import run_simulation

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/simulator", tags=["Simulator"])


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
# POST /simulator/run
# ─────────────────────────────────────────
@router.post("/run", response_model=SimulationResult, status_code=status.HTTP_201_CREATED)
def run_simulation_endpoint(
    request: SimulationRequest,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
):
    """
    Run a battery degradation simulation for the given scenario.
    Stores the result and returns a full SimulationResult.
    """
    battery = _get_battery_for_user(db, request.battery_id, current_user)

    try:
        sim_result = run_simulation(request, battery)
    except Exception as exc:
        logger.error("Simulation failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Simulation error: {exc}")

    # Persist simulation parameters and results
    simulation = Simulation(
        battery_id=battery.id,
        user_id=uuid.UUID(current_user),
        scenario_type=request.scenario_type,
        parameters={
            "temperature_c": request.temperature_c,
            "charge_rate_c": request.charge_rate_c,
            "depth_of_discharge": request.depth_of_discharge,
            "duration_days": request.duration_days,
        },
        results=sim_result,
    )
    db.add(simulation)
    db.commit()
    db.refresh(simulation)

    return SimulationResult(
        id=simulation.id,
        battery_id=simulation.battery_id,
        scenario_type=simulation.scenario_type,
        soh_trajectory=sim_result["soh_trajectory"],
        final_soh=sim_result["final_soh"],
        degradation_pct=sim_result["degradation_pct"],
        estimated_range_loss_pct=sim_result["estimated_range_loss_pct"],
        recommendations=sim_result["recommendations"],
        created_at=simulation.created_at,
    )
