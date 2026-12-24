"""Generate synthetic onboarding dataset and train a leakage-free XGBoost drop-off model.

IMPORTANT:
Synthetic data is strictly for prototype demonstration and pipeline validation.
Do NOT claim production accuracy before retraining on anonymized historical company data.
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBClassifier

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
RANDOM_SEED = 42
STAGES = ["registration", "document_upload", "ekyc", "risk_profile", "npwp"]


def generate_synthetic_dataset(n_samples: int = 2500, seed: int = RANDOM_SEED) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    stage = rng.choice(STAGES, size=n_samples, p=[0.12, 0.22, 0.30, 0.20, 0.16])
    time_in_stage = np.round(rng.exponential(scale=8.0, size=n_samples) + 0.5, 2)
    failed_attempts = rng.poisson(lam=0.8, size=n_samples)
    help_request_count = rng.poisson(lam=0.5, size=n_samples)
    previous_stage_delay = np.round(rng.exponential(scale=4.0, size=n_samples), 2)
    last_activity_hours = np.round(rng.exponential(scale=10.0, size=n_samples), 2)

    stage_risk = np.select(
        [stage == "ekyc", stage == "document_upload", stage == "npwp", stage == "risk_profile"],
        [0.85, 0.65, 0.45, 0.30],
        default=0.10,
    )

    logit = (
        -1.6
        + stage_risk
        + 0.72 * failed_attempts
        + 0.06 * time_in_stage
        + 0.08 * last_activity_hours
        + 0.05 * previous_stage_delay
        - 0.22 * help_request_count
        + rng.normal(0, 0.45, size=n_samples)
    )
    prob = 1.0 / (1.0 + np.exp(-logit))
    # 1 = drop-off, 0 = completed
    label = rng.binomial(1, prob)

    df = pd.DataFrame(
        {
            "onboarding_stage": stage,
            "time_in_stage": time_in_stage,
            "failed_attempts": failed_attempts,
            "help_request_count": help_request_count,
            "previous_stage_delay": previous_stage_delay,
            "last_activity_hours": last_activity_hours,
            "onboarding_completion_label": label,
        }
    )
    return df


def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    denom = np.maximum(out["time_in_stage"], 0.5)
    out["failure_rate_per_hour"] = out["failed_attempts"] / denom
    out["inactivity_ratio"] = out["last_activity_hours"] / denom
    out["is_friction_stage"] = out["onboarding_stage"].isin(["ekyc", "document_upload"]).astype(int)
    return out


def evaluate_predictions(y_true: np.ndarray, y_prob: np.ndarray, threshold: float = 0.5) -> dict[str, object]:
    y_pred = (y_prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return {
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_prob)), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def main() -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    raw_df = generate_synthetic_dataset()
    raw_df.to_csv(ARTIFACTS_DIR / "synthetic_onboarding.csv", index=False)

    df = add_engineered_features(raw_df)
    target = "onboarding_completion_label"
    feature_cols = [c for c in df.columns if c != target]

    X = df[feature_cols]
    y = df[target].to_numpy()

    # Stratified 70 / 15 / 15 split to prevent leakage and preserve class balance.
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=RANDOM_SEED
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=RANDOM_SEED
    )

    cat_features = ["onboarding_stage"]
    num_features = [c for c in feature_cols if c not in cat_features]

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features),
            ("num", "passthrough", num_features),
        ]
    )

    pos_count = int(y_train.sum())
    neg_count = int(len(y_train) - pos_count)
    scale_pos_weight = float(neg_count / max(pos_count, 1))

    model = XGBClassifier(
        n_estimators=160,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        scale_pos_weight=scale_pos_weight,
        eval_metric="logloss",
        random_state=RANDOM_SEED,
    )

    pipeline = Pipeline(steps=[("preprocessor", preprocessor), ("model", model)])
    pipeline.fit(X_train, y_train)

    # Leakage-free baseline comparisons on the exact same stratified split.
    baseline_preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features),
            ("num", StandardScaler(), num_features),
        ]
    )
    logreg_pipeline = Pipeline(
        steps=[
            ("preprocessor", baseline_preprocessor),
            ("model", LogisticRegression(max_iter=500, class_weight="balanced", random_state=RANDOM_SEED)),
        ]
    )
    logreg_pipeline.fit(X_train, y_train)
    logreg_probs = logreg_pipeline.predict_proba(X_test)[:, 1]
    logreg_metrics = evaluate_predictions(y_test, logreg_probs)
    logreg_metrics["brier_score"] = round(float(brier_score_loss(y_test, logreg_probs)), 4)

    dummy = DummyClassifier(strategy="prior")
    dummy.fit(X_train, y_train)
    dummy_probs = dummy.predict_proba(X_test)[:, 1]
    dummy_metrics = evaluate_predictions(y_test, dummy_probs)
    dummy_metrics["brier_score"] = round(float(brier_score_loss(y_test, dummy_probs)), 4)

    val_probs = pipeline.predict_proba(X_val)[:, 1]
    test_probs = pipeline.predict_proba(X_test)[:, 1]
    val_metrics = evaluate_predictions(y_val, val_probs)
    test_metrics = evaluate_predictions(y_test, test_probs)
    test_metrics["brier_score"] = round(float(brier_score_loss(y_test, test_probs)), 4)

    threshold_analysis = [
        {"threshold": th, **evaluate_predictions(y_test, test_probs, threshold=th)}
        for th in [0.3, 0.4, 0.5, 0.6, 0.7]
    ]

    feature_names = pipeline.named_steps["preprocessor"].get_feature_names_out().tolist()
    importances = pipeline.named_steps["model"].feature_importances_.tolist()
    ranked_importance = sorted(
        [{"feature": f, "importance": round(float(v), 4)} for f, v in zip(feature_names, importances)],
        key=lambda item: item["importance"],
        reverse=True,
    )

    joblib.dump(pipeline, ARTIFACTS_DIR / "model.joblib")

    report = {
        "model_version": "xgb-synthetic-v1",
        "disclaimer": (
            "Synthetic dataset only — NOT production performance. "
            "Retrain on anonymized historical SimInvest data before any pilot claim."
        ),
        "dataset": {
            "total_rows": len(raw_df),
            "train_rows": len(X_train),
            "val_rows": len(X_val),
            "test_rows": len(X_test),
            "positive_class_label": "1 = drop_off, 0 = completed",
            "positive_rate": round(float(y.mean()), 4),
            "scale_pos_weight": round(scale_pos_weight, 4),
        },
        "validation_metrics": val_metrics,
        "test_metrics": test_metrics,
        "baseline_comparison": {
            "majority_prior_dummy": dummy_metrics,
            "logistic_regression_balanced": logreg_metrics,
            "xgboost_synthetic": test_metrics,
            "leakage_checks": [
                "No post-onboarding/future columns used in feature set",
                "OneHotEncoder and StandardScaler fitted strictly inside train Pipeline",
                "Stratified 70/15/15 train/val/test split preserved class ratio",
            ],
        },
        "threshold_analysis": threshold_analysis,
        "feature_importance": ranked_importance[:10],
    }

    (ARTIFACTS_DIR / "metrics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

