"""FastAPI inference sidecar for TEMAN DAFTAR drop-off risk prediction.

Boundary:
XGBoost predicts risk probability ONLY. It never sends messages, overrides consent,
or modifies onboarding/account status.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from generate_and_train import add_engineered_features

logger = logging.getLogger("teman_daftar_ml")

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "artifacts" / "model.joblib"
METRICS_PATH = BASE_DIR / "artifacts" / "metrics.json"


def _load_verified_pipeline() -> object | None:
    if not MODEL_PATH.exists():
        return None
    expected_sha256 = os.getenv("ML_MODEL_SHA256", "").strip().lower()
    if expected_sha256:
        actual_sha256 = hashlib.sha256(MODEL_PATH.read_bytes()).hexdigest().lower()
        if not hmac.compare_digest(actual_sha256, expected_sha256):
            logger.error("Model artifact SHA-256 mismatch; refusing to load model.joblib.")
            return None
    return joblib.load(MODEL_PATH)


def verify_ml_api_key(x_ml_api_key: str | None = Header(default=None)) -> None:
    expected = os.getenv("ML_SERVICE_API_KEY", "").strip()
    if not expected:
        # Local dev fallback when key is unset; MUST be set in staging/production.
        return
    provided = (x_ml_api_key or "").strip()
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing X-ML-API-Key.")


app = FastAPI(title="TEMAN DAFTAR ML Risk Service", version="1.1.0")
_pipeline = _load_verified_pipeline()


class PredictionRequest(BaseModel):
    onboarding_stage: Literal["registration", "document_upload", "ekyc", "risk_profile", "npwp"]
    time_in_stage: float = Field(ge=0, le=720, default=1.0)
    failed_attempts: int = Field(ge=0, le=50, default=0)
    help_request_count: int = Field(ge=0, le=200, default=0)
    previous_stage_delay: float = Field(ge=0, le=720, default=0.0)
    last_activity_hours: float = Field(ge=0, le=2160, default=0.5)


class PredictionResponse(BaseModel):
    drop_off_probability: float
    risk_tier: Literal["low", "medium", "high"]
    model_version: str
    scoring_source: str = "xgboost"
    top_factors: list[str]
    disclaimer: str


def risk_tier_for(probability: float) -> Literal["low", "medium", "high"]:
    if probability >= 0.65:
        return "high"
    if probability >= 0.35:
        return "medium"
    return "low"


def explain_factors(req: PredictionRequest) -> list[str]:
    factors: list[str] = []
    if req.failed_attempts >= 2:
        factors.append(f"failed_attempts_high ({req.failed_attempts})")
    elif req.failed_attempts == 1:
        factors.append("failed_attempts_detected (1)")
    if req.onboarding_stage in {"ekyc", "document_upload"}:
        factors.append(f"high_friction_stage ({req.onboarding_stage})")
    if req.last_activity_hours >= 12:
        factors.append(f"inactivity_gap ({req.last_activity_hours:.1f}h)")
    if req.time_in_stage >= 12:
        factors.append(f"long_stage_duration ({req.time_in_stage:.1f}h)")
    if req.help_request_count > 0:
        factors.append(f"help_requests ({req.help_request_count})")
    return factors or ["normal_progression"]


@app.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "model_loaded": _pipeline is not None,
        "auth_enabled": bool(os.getenv("ML_SERVICE_API_KEY", "").strip()),
    }


@app.get("/metrics", dependencies=[Depends(verify_ml_api_key)])
def metrics() -> dict[str, object]:
    if not METRICS_PATH.exists():
        raise HTTPException(status_code=404, detail="metrics.json not found; run generate_and_train.py first.")
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


@app.post("/predict", response_model=PredictionResponse, dependencies=[Depends(verify_ml_api_key)])
def predict(req: PredictionRequest) -> PredictionResponse:
    if _pipeline is None:
        raise HTTPException(status_code=503, detail="XGBoost model artifact not trained yet.")

    df = pd.DataFrame([req.model_dump()])
    features = add_engineered_features(df)
    probability = float(_pipeline.predict_proba(features)[0, 1])
    probability = round(min(max(probability, 0.0), 1.0), 4)

    return PredictionResponse(
        drop_off_probability=probability,
        risk_tier=risk_tier_for(probability),
        model_version="xgb-synthetic-v1",
        scoring_source="xgboost",
        top_factors=explain_factors(req),
        disclaimer="Synthetic model for prototype demonstration only; never overrides consent or account status.",
    )
