import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers import batteries, telemetry, predictions, alerts, simulator

logger = logging.getLogger(__name__)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    - Trains / loads ML models on startup (non-blocking if DB unavailable).
    - Creates database tables.
    """
    logger.info("VoltTwin AI API starting up...")

    # Ensure ML models are loaded / trained
    try:
        from ml.train import load_or_train_models
        xgb_model, iso_model = load_or_train_models()
        app.state.xgb_model = xgb_model
        app.state.iso_model = iso_model
        logger.info("ML models ready.")
    except Exception as exc:
        logger.error("Failed to load/train ML models: %s", exc, exc_info=True)

    # Initialise database tables
    try:
        init_db()
        logger.info("Database initialised.")
    except Exception as exc:
        logger.warning("Database init skipped (may not be configured yet): %s", exc)

    yield

    logger.info("VoltTwin AI API shutting down.")


app = FastAPI(
    title="VoltTwin AI API",
    version="1.0.0",
    description="Digital twin and AI-powered battery health monitoring platform.",
    lifespan=lifespan,
)

# ─────────────────────────────────────────
# CORS Middleware
# ─────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────
# Routers
# ─────────────────────────────────────────
app.include_router(batteries.router)
app.include_router(telemetry.router)
app.include_router(predictions.router)
app.include_router(alerts.router)
app.include_router(simulator.router)


# ─────────────────────────────────────────
# Root & Health Endpoints
# ─────────────────────────────────────────

@app.get("/", tags=["Root"])
def root():
    return {"status": "ok", "service": "VoltTwin AI API"}


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
