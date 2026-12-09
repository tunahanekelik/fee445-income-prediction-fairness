"""
server.py — FairScore AI: Algorithmic Fairness & Income Intelligence Studio
==========================================================================
FEE445 — Data Science and Business Analytics

FastAPI backend that serves the bespoke frontend and exposes:
    GET  /api/overview  -> dataset stats, model benchmark, SHAP, fairness audit
    POST /api/simulate  -> live scoring + Male/Female ceteris paribus counterfactual

Run:
    python server.py            (opens http://localhost:8000 automatically)
    python server.py --no-browser
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import threading
import time
import warnings
import webbrowser
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import joblib
import numpy as np
import pandas as pd
import uvicorn
import xgboost as xgb
from fairlearn.postprocessing import ThresholdOptimizer
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sklearn.base import BaseEstimator, ClassifierMixin

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Paths & feature schema (identical to src/02 and src/03)
# ---------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
FIG_DIR = ROOT / "outputs" / "figures"
TABLE_DIR = ROOT / "outputs" / "tables"
FRONTEND_DIR = ROOT / "frontend"
HOST, PORT = "127.0.0.1", 8000

NUMERIC_FEATURES = ["age", "education-num", "capital-gain", "capital-loss", "hours-per-week"]
CATEGORICAL_FEATURES = [
    "workclass", "education", "marital-status", "occupation",
    "relationship", "race", "sex", "native-country",
]
FEATURE_COLS = NUMERIC_FEATURES + CATEGORICAL_FEATURES

PROTECTED = {"sex", "race"}
PROXIES = {"marital-status", "relationship"}

FEATURE_LABELS = {
    "age": "Age", "education-num": "Education (Years)", "capital-gain": "Capital Gain",
    "capital-loss": "Capital Loss", "hours-per-week": "Hours / Week", "workclass": "Workclass",
    "education": "Education", "marital-status": "Marital Status", "occupation": "Occupation",
    "relationship": "Relationship", "race": "Race", "sex": "Sex", "native-country": "Native Country",
}

FIGURES = [
    {"id": "fig1", "file": "fig1_income_distribution.png", "title": "Target Distribution", "view": "eda"},
    {"id": "fig2", "file": "fig2_income_by_demographics.png", "title": "Income by Sex & Race", "view": "eda"},
    {"id": "fig3", "file": "fig3_education_occupation_impact.png", "title": "Education & Occupation Impact", "view": "eda"},
    {"id": "fig4", "file": "fig4_roc_curves.png", "title": "ROC Curve Comparison", "view": "models"},
    {"id": "fig5", "file": "fig5_shap_summary.png", "title": "SHAP Beeswarm Summary", "view": "models"},
    {"id": "fig8", "file": "fig8_model_comparison_dashboard.png", "title": "Model & Proxy Risk Dashboard", "view": "models"},
    {"id": "fig6", "file": "fig6_subgroup_disparity.png", "title": "Baseline Subgroup Disparity", "view": "fairness"},
    {"id": "fig7", "file": "fig7_fairness_mitigation_tradeoff.png", "title": "Mitigation Trade-off", "view": "fairness"},
    {"id": "fig9", "file": "fig9_executive_fairness_summary.png", "title": "Executive Fairness Summary", "view": "fairness"},
]

# Presentation scenarios (Scenario A calibrated via grid search over 25,920
# profiles: baseline decision flips on sex alone, Equalized Odds restores parity).
SCENARIOS = [
    {
        "id": "A", "name": "Ceteris Paribus Bias Trap",
        "tagline": "Identical résumé — baseline flips the decision on sex alone",
        "profile": {
            "age": 48, "education": "Bachelors", "occupation": "Exec-managerial",
            "hours_per_week": 50, "marital_status": "Divorced", "relationship": "Unmarried",
            "workclass": "Private", "capital_gain": 0, "capital_loss": 0,
            "race": "White", "sex": "Female",
        },
    },
    {
        "id": "B", "name": "High-Capital Executive",
        "tagline": "Strong signals — both models agree on >$50K",
        "profile": {
            "age": 48, "education": "Masters", "occupation": "Exec-managerial",
            "hours_per_week": 55, "marital_status": "Married-civ-spouse", "relationship": "Husband",
            "workclass": "Private", "capital_gain": 15024, "capital_loss": 0,
            "race": "White", "sex": "Male",
        },
    },
    {
        "id": "C", "name": "Early-Career Service Associate",
        "tagline": "Low-signal profile — both models agree on ≤$50K",
        "profile": {
            "age": 24, "education": "HS-grad", "occupation": "Other-service",
            "hours_per_week": 35, "marital_status": "Never-married", "relationship": "Own-child",
            "workclass": "Private", "capital_gain": 0, "capital_loss": 0,
            "race": "White", "sex": "Female",
        },
    },
]


# ---------------------------------------------------------------------------
# Model wrapper (pandas 3.0 + Fairlearn float64 compatibility, as in src/03)
# ---------------------------------------------------------------------------
class Float64EstimatorWrapper(BaseEstimator, ClassifierMixin):
    def __init__(self, estimator):
        self.estimator = estimator
        self.classes_ = getattr(estimator, "classes_", np.array([0, 1]))

    def fit(self, X, y=None):
        return self

    def predict(self, X):
        return self.estimator.predict(X)

    def predict_proba(self, X):
        return np.asarray(self.estimator.predict_proba(X), dtype=np.float64)


# ---------------------------------------------------------------------------
# Startup: ensure artifacts, load models, precompute payloads
# ---------------------------------------------------------------------------
STATE: dict = {}


def ensure_artifacts() -> None:
    """Self-heal a fresh clone by running the pipeline if artifacts are missing."""
    required = [
        DATA_DIR / "train.csv", DATA_DIR / "adult_clean.csv", DATA_DIR / "best_model.joblib",
        TABLE_DIR / "model_performance.csv", TABLE_DIR / "fairness_comparison.csv",
        FIG_DIR / "fig9_executive_fairness_summary.png",
    ]
    if all(p.exists() for p in required):
        return
    print("[FairScore] Artifacts missing — running the analysis pipeline (first run only)...")
    for script in [
        "01_eda_and_preprocessing.py", "02_modeling_and_xai.py",
        "03_fairness_audit_and_mitigation.py", "04_publication_visuals.py",
    ]:
        print(f"[FairScore]   -> src/{script}")
        subprocess.run([sys.executable, str(ROOT / "src" / script)], check=True, cwd=ROOT)


def records(df: pd.DataFrame) -> list[dict]:
    return df.replace({np.nan: None}).to_dict(orient="records")


def rate_table(df: pd.DataFrame, col: str) -> list[dict]:
    g = df.groupby(col)["income"].agg(["mean", "count"]).reset_index()
    g = g.sort_values("mean", ascending=False)
    return [
        {"group": r[col], "rate": round(float(r["mean"]) * 100, 2), "count": int(r["count"])}
        for _, r in g.iterrows()
    ]


def map_feature_names(raw_names: np.ndarray) -> list[tuple[str, str | None]]:
    """Map transformed column names back to (original_feature, category)."""
    cats_by_len = sorted(CATEGORICAL_FEATURES, key=len, reverse=True)
    out = []
    for n in raw_names:
        if n.startswith("num__"):
            out.append((n[5:], None))
            continue
        rest = n[5:]
        for c in cats_by_len:
            if rest.startswith(c + "_"):
                out.append((c, rest[len(c) + 1:]))
                break
        else:
            out.append((rest, None))
    return out


def extract_thresholds(to: ThresholdOptimizer) -> list[dict]:
    """Expose the learned group-specific randomized thresholds (for the audit view)."""
    out = []
    try:
        for group, d in to.interpolated_thresholder_.interpolation_dict.items():
            ops = []
            for k in ("0", "1"):
                op = d[f"operation{k}"]
                ops.append({
                    "p": round(float(d[f"p{k}"]), 4),
                    "threshold": round(float(getattr(op, "_threshold", np.nan)), 4),
                })
            out.append({
                "group": str(group),
                "p_ignore": round(float(d.get("p_ignore", 0.0)), 4),
                "prediction_constant": round(float(d.get("prediction_constant", 0.0)), 4),
                "operations": ops,
                "effective_threshold": round(sum(o["p"] * o["threshold"] for o in ops), 4),
            })
    except Exception as exc:  # pragma: no cover - defensive
        print(f"[FairScore] Could not extract thresholds: {exc}")
    return out


def load_state() -> None:
    t0 = time.perf_counter()
    ensure_artifacts()

    clean = pd.read_csv(DATA_DIR / "adult_clean.csv")
    train = pd.read_csv(DATA_DIR / "train.csv")
    pipe = joblib.load(DATA_DIR / "best_model.joblib")

    fair = ThresholdOptimizer(
        estimator=Float64EstimatorWrapper(pipe),
        constraints="equalized_odds",
        objective="accuracy_score",
        predict_method="predict_proba",
        prefit=True,
    )
    fair.fit(train[FEATURE_COLS], train["income"], sensitive_features=train["sex"])

    pre = pipe.named_steps["preprocessor"]
    booster = pipe.named_steps["classifier"].get_booster()
    feat_map = map_feature_names(pre.get_feature_names_out())

    edu_map = (
        clean[["education", "education-num"]].drop_duplicates()
        .sort_values("education-num").set_index("education")["education-num"].astype(int).to_dict()
    )

    t = {name: pd.read_csv(TABLE_DIR / f"{name}.csv") for name in [
        "dataset_summary", "model_performance", "shap_feature_importance", "fairness_comparison",
        "subgroup_metrics_sex", "subgroup_metrics_sex_after_eo",
        "subgroup_metrics_race", "subgroup_metrics_race_after_eo",
    ]}
    for k in ("subgroup_metrics_sex_after_eo", "subgroup_metrics_race_after_eo"):
        t[k].columns = [c.title() if c in ("sex", "race") else c for c in t[k].columns]

    fc = t["fairness_comparison"]

    def stage(attr: str, s: str) -> dict:
        return fc[(fc["Sensitive Attribute"] == attr) & (fc["Model Stage"] == s)].iloc[0].to_dict()

    sex_b, sex_eo = stage("Sex", "Baseline (Unmitigated)"), stage("Sex", "Mitigated (Equalized Odds)")
    perf = t["model_performance"]
    best = perf.sort_values("ROC-AUC", ascending=False).iloc[0]

    race_b = t["subgroup_metrics_race"].set_index("Race")
    race_a = t["subgroup_metrics_race_after_eo"].set_index("Race")
    wb_before = (race_b.loc["White", "TPR"] - race_b.loc["Black", "TPR"]) * 100
    wb_after = (race_a.loc["White", "TPR"] - race_a.loc["Black", "TPR"]) * 100

    overview = {
        "kpis": {
            "best_model": best["Model"],
            "roc_auc": float(best["ROC-AUC"]),
            "accuracy": float(best["Accuracy"]),
            "f1": float(best["F1-Score"]),
            "eod_before": float(sex_b["EOD"]),
            "eod_after": float(sex_eo["EOD"]),
            "eod_reduction_pct": round((sex_eo["EOD"] - sex_b["EOD"]) / sex_b["EOD"] * 100, 1),
            "dpd_before": float(sex_b["DPD"]),
            "dpd_after": float(sex_eo["DPD"]),
            "accuracy_after": float(sex_eo["Accuracy"]),
            "accuracy_cost_pp": round((sex_eo["Accuracy"] - sex_b["Accuracy"]) * 100, 2),
            "wb_tpr_gap_before": round(float(wb_before), 2),
            "wb_tpr_gap_after": round(float(wb_after), 2),
        },
        "dataset": {
            "summary": records(t["dataset_summary"]),
            "n_clean": int(len(clean)),
            "n_train": int(len(train)),
            "class_balance": {
                "low": int((clean["income"] == 0).sum()),
                "high": int((clean["income"] == 1).sum()),
            },
            "overall_rate": round(float(clean["income"].mean()) * 100, 2),
            "by_sex": rate_table(clean, "sex"),
            "by_race": rate_table(clean, "race"),
            "by_education": sorted(rate_table(clean, "education"), key=lambda r: edu_map[r["group"]]),
            "by_occupation": rate_table(clean, "occupation"),
        },
        "models": records(perf),
        "shap": records(t["shap_feature_importance"]),
        "fairness": {
            "comparison": records(fc),
            "subgroups": {
                "sex_before": records(t["subgroup_metrics_sex"]),
                "sex_after": records(t["subgroup_metrics_sex_after_eo"]),
                "race_before": records(t["subgroup_metrics_race"]),
                "race_after": records(t["subgroup_metrics_race_after_eo"]),
            },
            "thresholds": extract_thresholds(fair),
        },
        "figures": FIGURES,
        "scenarios": SCENARIOS,
        "options": {
            "education": list(edu_map.keys()),
            "occupation": sorted(clean["occupation"].unique().tolist()),
            "marital_status": sorted(clean["marital-status"].unique().tolist()),
            "relationship": sorted(clean["relationship"].unique().tolist()),
            "workclass": sorted(clean["workclass"].unique().tolist()),
            "race": sorted(clean["race"].unique().tolist()),
            "sex": ["Male", "Female"],
        },
    }

    STATE.update(
        pipe=pipe, fair=fair, pre=pre, booster=booster, feat_map=feat_map,
        edu_map=edu_map, overview=overview, options=overview["options"],
    )
    print(f"[FairScore] Models ready in {time.perf_counter() - t0:.2f}s "
          f"(XGBoost baseline + Fairlearn Equalized Odds).")


# ---------------------------------------------------------------------------
# Inference helpers
# ---------------------------------------------------------------------------
class Profile(BaseModel):
    age: int = Field(38, ge=17, le=90)
    education: str = "Bachelors"
    occupation: str = "Exec-managerial"
    hours_per_week: int = Field(45, ge=1, le=99)
    marital_status: str = "Married-civ-spouse"
    relationship: str = "Husband"
    workclass: str = "Private"
    capital_gain: int = Field(0, ge=0, le=99999)
    capital_loss: int = Field(0, ge=0, le=4356)
    race: str = "White"
    sex: Literal["Male", "Female"] = "Male"
    counterfactual_mode: Literal["strict", "proxy"] = "strict"


def to_row(p: Profile, sex: str | None = None, relationship: str | None = None) -> dict:
    return {
        "age": p.age,
        "education-num": STATE["edu_map"][p.education],
        "capital-gain": p.capital_gain,
        "capital-loss": p.capital_loss,
        "hours-per-week": p.hours_per_week,
        "workclass": p.workclass,
        "education": p.education,
        "marital-status": p.marital_status,
        "occupation": p.occupation,
        "relationship": relationship or p.relationship,
        "race": p.race,
        "sex": sex or p.sex,
        "native-country": "United-States",
    }


def validate(p: Profile) -> None:
    opts = STATE["options"]
    checks = {
        "education": p.education, "occupation": p.occupation, "marital_status": p.marital_status,
        "relationship": p.relationship, "workclass": p.workclass, "race": p.race,
    }
    for key, val in checks.items():
        if val not in opts[key]:
            raise HTTPException(status_code=422, detail=f"Unknown {key}: {val!r}")


def score_rows(rows: list[dict]) -> list[dict]:
    X = pd.DataFrame(rows)[FEATURE_COLS]
    base = STATE["pipe"].predict_proba(X)[:, 1].astype(float)
    fair = STATE["fair"].interpolated_thresholder_._pmf_predict(
        X, sensitive_features=X["sex"]
    )[:, 1].astype(float)
    return [
        {
            "sex": rows[i]["sex"],
            "relationship": rows[i]["relationship"],
            "base_prob": round(float(base[i]), 4),
            "base_decision": int(base[i] >= 0.5),
            "fair_score": round(float(fair[i]), 4),
            "fair_decision": int(fair[i] >= 0.5),
        }
        for i in range(len(rows))
    ]


def risk_drivers(row: dict, top_k: int = 8) -> list[dict]:
    """Per-prediction exact TreeSHAP contributions, aggregated to original features."""
    X = pd.DataFrame([row])[FEATURE_COLS]
    Xt = STATE["pre"].transform(X)
    contribs = STATE["booster"].predict(xgb.DMatrix(np.asarray(Xt, dtype=np.float32)), pred_contribs=True)[0]
    agg: dict[str, float] = {}
    for (feat, _cat), val in zip(STATE["feat_map"], contribs[:-1]):
        agg[feat] = agg.get(feat, 0.0) + float(val)
    drivers = []
    for feat, val in agg.items():
        drivers.append({
            "feature": feat,
            "label": FEATURE_LABELS.get(feat, feat),
            "value": str(row[feat]),
            "shap": round(val, 4),
            "kind": "protected" if feat in PROTECTED else "proxy" if feat in PROXIES else "economic",
        })
    drivers.sort(key=lambda d: abs(d["shap"]), reverse=True)
    return drivers[:top_k]


def counterfactual_relationship(p: Profile, target_sex: str) -> str:
    if p.counterfactual_mode != "proxy":
        return p.relationship
    if p.relationship == "Husband" and target_sex == "Female":
        return "Wife"
    if p.relationship == "Wife" and target_sex == "Male":
        return "Husband"
    return p.relationship


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_state()
    yield


app = FastAPI(title="FairScore AI", version="1.0.0", lifespan=lifespan)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "models_loaded": "pipe" in STATE}


@app.get("/api/overview")
def overview() -> dict:
    return STATE["overview"]


@app.post("/api/simulate")
def simulate(p: Profile) -> dict:
    t0 = time.perf_counter()
    validate(p)

    submitted_row = to_row(p)
    male_row = to_row(p, "Male", counterfactual_relationship(p, "Male"))
    female_row = to_row(p, "Female", counterfactual_relationship(p, "Female"))
    submitted, male, female = score_rows([submitted_row, male_row, female_row])

    base_gap = round((male["base_prob"] - female["base_prob"]) * 100, 2)
    fair_gap = round((male["fair_score"] - female["fair_score"]) * 100, 2)
    base_flip = male["base_decision"] != female["base_decision"]
    fair_flip = male["fair_decision"] != female["fair_decision"]

    if base_flip and not fair_flip:
        verdict = {"code": "PARITY_RESTORED", "label": "Bias Gap Eliminated",
                   "detail": "Baseline decision flips on sex alone; Equalized Odds restores an identical decision."}
    elif base_flip and fair_flip:
        verdict = {"code": "THRESHOLD_EFFECT", "label": "Group-Threshold Effect",
                   "detail": "Equalized Odds equalises error rates at group level; individual borderline cases can still differ."}
    elif not base_flip and fair_flip:
        verdict = {"code": "THRESHOLD_EFFECT", "label": "Group-Threshold Effect",
                   "detail": "Group-specific thresholds change this borderline decision — a known cost of post-processing."}
    else:
        verdict = {"code": "CONSISTENT", "label": "Fairness Verified",
                   "detail": "Both models return the same decision for Male and Female counterparts."}

    return {
        "submitted": submitted,
        "counterfactual": {
            "mode": p.counterfactual_mode,
            "male": male,
            "female": female,
            "baseline_gap_pp": base_gap,
            "fair_gap_pp": fair_gap,
            "baseline_flip": base_flip,
            "fair_flip": fair_flip,
            "verdict": verdict,
        },
        "drivers": risk_drivers(submitted_row),
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


app.mount("/figures", StaticFiles(directory=FIG_DIR), name="figures")
app.mount("/vendor", StaticFiles(directory=FRONTEND_DIR / "vendor"), name="vendor")
app.mount("/frontend", StaticFiles(directory=FRONTEND_DIR), name="frontend")


@app.get("/")
def index() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html", headers={"Cache-Control": "no-cache, no-store, must-revalidate"})


@app.get("/app.js")
def app_js() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "app.js", media_type="application/javascript", headers={"Cache-Control": "no-cache, no-store, must-revalidate"})


def main() -> None:
    parser = argparse.ArgumentParser(description="FairScore AI server")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open the browser")
    parser.add_argument("--port", type=int, default=PORT)
    args = parser.parse_args()

    url = f"http://localhost:{args.port}"
    print(f"\n  FairScore AI — Algorithmic Fairness & Income Intelligence Studio\n  -> {url}\n")
    if not args.no_browser:
        threading.Timer(3.0, lambda: webbrowser.open(url)).start()
    uvicorn.run(app, host=HOST, port=args.port, log_level="warning")


if __name__ == "__main__":
    main()
