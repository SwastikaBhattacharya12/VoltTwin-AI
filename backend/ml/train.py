"""
train.py — Training pipeline for VoltTwin ML models.

Functions:
  train_xgboost_model()        -> XGBRegressor  (saves to ml/models/xgb_soh_predictor.joblib)
  train_isolation_forest()     -> IsolationForest (saves to ml/models/isolation_forest.joblib)
  load_or_train_models()       -> tuple[XGBRegressor, IsolationForest]
"""

import logging
import os
import random
from pathlib import Path
from typing import Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import xgboost as xgb

from ml.synthetic_data import generate_telemetry_series
from ml.features import extract_features

logger = logging.getLogger(__name__)

MODELS_DIR = Path(__file__).parent / "models"
XGB_MODEL_PATH = MODELS_DIR / "xgb_soh_predictor.joblib"
ISO_MODEL_PATH = MODELS_DIR / "isolation_forest.joblib"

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


def _build_training_dataset(n_batteries: int = 500) -> Tuple[pd.DataFrame, pd.Series]:
    """
    Generate a training dataset by simulating n_batteries batteries with
    varied chemistries, initial SOH values, and usage patterns.

    Target: SOH at +30 days from the last reading of each simulated period.
    """
    chemistries = ["NMC", "LFP", "NCA"]
    all_features = []
    all_targets = []

    rng = np.random.default_rng(42)

    for i in range(n_batteries):
        chemistry = random.choice(chemistries)
        initial_soh = float(rng.uniform(70.0, 100.0))
        days = int(rng.integers(30, 120))
        readings_per_day = 24

        # Current period telemetry
        series = generate_telemetry_series(
            battery_chemistry=chemistry,
            initial_soh=initial_soh,
            days=days,
            readings_per_day=readings_per_day,
        )
        if len(series) < 10:
            continue

        features_df = extract_features(series)

        # Target: SOH 30 days further along
        # Approximate by extending the simulation 30 more days
        extended = generate_telemetry_series(
            battery_chemistry=chemistry,
            initial_soh=series[-1]["soh"],
            days=30,
            readings_per_day=4,  # fewer readings for speed
        )
        if not extended:
            continue

        target_soh = extended[-1]["soh"]

        all_features.append(features_df)
        all_targets.append(target_soh)

    if not all_features:
        raise RuntimeError("No training data generated.")

    X = pd.concat(all_features, ignore_index=True)
    y = pd.Series(all_targets, name="target_soh_30d")

    # Align columns
    for col in FEATURE_COLUMNS:
        if col not in X.columns:
            X[col] = 0.0
    X = X[FEATURE_COLUMNS]

    return X, y


def train_xgboost_model() -> xgb.XGBRegressor:
    """
    Train an XGBoost regressor to predict SOH at +30 days.
    Saves the trained model to ml/models/xgb_soh_predictor.joblib.
    """
    logger.info("Building XGBoost training dataset (500 batteries)...")
    X, y = _build_training_dataset(n_batteries=500)

    X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.15, random_state=42)

    model = xgb.XGBRegressor(
        n_estimators=300,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        min_child_weight=3,
        reg_alpha=0.1,
        reg_lambda=1.0,
        objective="reg:squarederror",
        eval_metric="mae",
        random_state=42,
        n_jobs=-1,
    )

    model.fit(
        X_train,
        y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )

    val_preds = model.predict(X_val)
    mae = mean_absolute_error(y_val, val_preds)
    logger.info("XGBoost validation MAE: %.4f SOH %%", mae)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, XGB_MODEL_PATH)
    logger.info("XGBoost model saved to %s", XGB_MODEL_PATH)

    return model


def train_isolation_forest() -> IsolationForest:
    """
    Train an Isolation Forest anomaly detector on normal battery telemetry.
    Saves the model to ml/models/isolation_forest.joblib.
    """
    logger.info("Building Isolation Forest training dataset...")
    X, _ = _build_training_dataset(n_batteries=300)

    iso = IsolationForest(
        n_estimators=200,
        contamination=0.05,  # ~5% anomaly rate in training data
        max_samples="auto",
        random_state=42,
        n_jobs=-1,
    )
    iso.fit(X)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(iso, ISO_MODEL_PATH)
    logger.info("Isolation Forest model saved to %s", ISO_MODEL_PATH)

    return iso


def load_or_train_models() -> Tuple[xgb.XGBRegressor, IsolationForest]:
    """
    Load models from disk if they exist, otherwise train and save them.

    Returns
    -------
    tuple: (xgb_model, isolation_forest_model)
    """
    xgb_model = None
    iso_model = None

    if XGB_MODEL_PATH.exists():
        try:
            xgb_model = joblib.load(XGB_MODEL_PATH)
            logger.info("Loaded XGBoost model from %s", XGB_MODEL_PATH)
        except Exception as exc:
            logger.warning("Failed to load XGBoost model: %s. Will retrain.", exc)
            xgb_model = None

    if ISO_MODEL_PATH.exists():
        try:
            iso_model = joblib.load(ISO_MODEL_PATH)
            logger.info("Loaded Isolation Forest model from %s", ISO_MODEL_PATH)
        except Exception as exc:
            logger.warning("Failed to load Isolation Forest model: %s. Will retrain.", exc)
            iso_model = None

    if xgb_model is None:
        logger.info("Training XGBoost model...")
        xgb_model = train_xgboost_model()

    if iso_model is None:
        logger.info("Training Isolation Forest model...")
        iso_model = train_isolation_forest()

    return xgb_model, iso_model
