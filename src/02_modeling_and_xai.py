"""
02_modeling_and_xai.py
======================
FEE445 - Data Science and Business Analytics
Project: Business Customer Income Prediction and Algorithmic Fairness

Step B: Build a unified preprocessing pipeline (ColumnTransformer with
StandardScaler + OneHotEncoder), train and evaluate three classifiers
(Logistic Regression, Random Forest, XGBoost), compare ROC curves, and
apply SHAP (TreeExplainer) on the best-performing tree model to inspect
feature attributions and potential proxy variables.
"""

from pathlib import Path
import warnings
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import shap
import xgboost as xgb
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Configuration & Paths
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
FIG_DIR = PROJECT_ROOT / "outputs" / "figures"
TABLE_DIR = PROJECT_ROOT / "outputs" / "tables"

for d in (FIG_DIR, TABLE_DIR):
    d.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

plt.rcParams.update({
    "figure.dpi": 300,
    "savefig.dpi": 300,
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans", "Arial", "Helvetica"],
    "axes.edgecolor": "#333333",
    "axes.linewidth": 0.8,
    "axes.titlesize": 13,
    "axes.titleweight": "bold",
    "axes.labelsize": 11,
    "axes.labelweight": "bold",
    "xtick.labelsize": 10,
    "ytick.labelsize": 10,
    "legend.fontsize": 10,
    "axes.spines.top": False,
    "axes.spines.right": False,
})

NUMERIC_FEATURES = [
    "age",
    "education-num",
    "capital-gain",
    "capital-loss",
    "hours-per-week",
]

CATEGORICAL_FEATURES = [
    "workclass",
    "education",
    "marital-status",
    "occupation",
    "relationship",
    "race",
    "sex",
    "native-country",
]


def build_preprocessor() -> ColumnTransformer:
    """Create ColumnTransformer with StandardScaler (num) and OneHotEncoder (cat)."""
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CATEGORICAL_FEATURES,
            ),
        ],
        remainder="drop",
    )


def clean_feature_names(raw_names: np.ndarray) -> list[str]:
    """Format ColumnTransformer feature names cleanly for publication figures."""
    cleaned = []
    for name in raw_names:
        if name.startswith("num__"):
            cleaned.append(name.replace("num__", "").replace("-", " ").title())
        elif name.startswith("cat__"):
            rest = name.replace("cat__", "")
            # Split only on first underscore between feature name and category
            parts = rest.split("_", 1)
            if len(parts) == 2:
                feat, cat = parts
                cleaned.append(f"{feat.replace('-', ' ').title()}: {cat}")
            else:
                cleaned.append(rest)
        else:
            cleaned.append(name)
    return cleaned


def train_and_evaluate(
    X_train: pd.DataFrame,
    y_train: pd.Series,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> tuple[pd.DataFrame, dict[str, Pipeline], dict[str, np.ndarray]]:
    """Train Logistic Regression, Random Forest, and XGBoost and compute metrics."""
    models = {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, C=1.0, random_state=RANDOM_STATE
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=300,
            max_depth=16,
            min_samples_leaf=4,
            n_jobs=-1,
            random_state=RANDOM_STATE,
        ),
        "XGBoost": xgb.XGBClassifier(
            n_estimators=300,
            max_depth=6,
            learning_rate=0.08,
            subsample=0.85,
            colsample_bytree=0.85,
            reg_lambda=1.5,
            eval_metric="logloss",
            random_state=RANDOM_STATE,
            n_jobs=-1,
        ),
    }

    results = []
    fitted_pipelines: dict[str, Pipeline] = {}
    proba_map: dict[str, np.ndarray] = {}

    for name, clf in models.items():
        print(f"[INFO] Training {name}...")
        pipe = Pipeline([
            ("preprocessor", build_preprocessor()),
            ("classifier", clf),
        ])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)
        y_prob = pipe.predict_proba(X_test)[:, 1]

        metrics = {
            "Model": name,
            "Accuracy": round(accuracy_score(y_test, y_pred), 4),
            "Precision": round(precision_score(y_test, y_pred), 4),
            "Recall": round(recall_score(y_test, y_pred), 4),
            "F1-Score": round(f1_score(y_test, y_pred), 4),
            "ROC-AUC": round(roc_auc_score(y_test, y_prob), 4),
        }
        results.append(metrics)
        fitted_pipelines[name] = pipe
        proba_map[name] = y_prob

    perf_df = pd.DataFrame(results).sort_values("ROC-AUC", ascending=False).reset_index(drop=True)
    perf_df.to_csv(TABLE_DIR / "model_performance.csv", index=False)
    with open(TABLE_DIR / "model_performance.md", "w", encoding="utf-8") as f:
        f.write(perf_df.to_markdown(index=False) + "\n")

    print("\n[INFO] Model Performance Comparison (Test Set):")
    print(perf_df.to_string(index=False))
    return perf_df, fitted_pipelines, proba_map


def plot_fig4_roc_curves(
    y_test: pd.Series, proba_map: dict[str, np.ndarray]
) -> None:
    """Figure 4: ROC Curves comparing Logistic Regression, Random Forest, and XGBoost."""
    styles = {
        "XGBoost": {"color": "#1f4e79", "lw": 2.4, "ls": "-"},
        "Random Forest": {"color": "#1b9e77", "lw": 2.1, "ls": "--"},
        "Logistic Regression": {"color": "#d95f02", "lw": 2.0, "ls": "-."},
    }

    fig, ax = plt.subplots(figsize=(7.6, 6.0))
    for name in ["XGBoost", "Random Forest", "Logistic Regression"]:
        y_prob = proba_map[name]
        fpr, tpr, _ = roc_curve(y_test, y_prob)
        auc_val = roc_auc_score(y_test, y_prob)
        st = styles[name]
        ax.plot(
            fpr, tpr,
            color=st["color"],
            linewidth=st["lw"],
            linestyle=st["ls"],
            label=f"{name} (AUC = {auc_val:.4f})",
        )

    ax.plot([0, 1], [0, 1], color="#888888", linestyle=":", linewidth=1.3, label="Random Classifier (AUC = 0.5000)")
    ax.set_xlim(-0.01, 1.01)
    ax.set_ylim(-0.01, 1.02)
    ax.set_xlabel("False Positive Rate (1 - Specificity)")
    ax.set_ylabel("True Positive Rate (Sensitivity / Recall)")
    ax.set_title("ROC Curve Comparison Across Predictive Models (Test Set)", pad=14)
    ax.legend(loc="lower right", frameon=True, facecolor="white", edgecolor="#cccccc")
    ax.grid(True, linestyle="--", alpha=0.45, color="#cccccc")

    out_path = FIG_DIR / "fig4_roc_curves.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def compute_and_plot_shap(
    best_pipe: Pipeline, X_test: pd.DataFrame, model_name: str
) -> None:
    """Compute TreeSHAP values on best tree model and save fig5_shap_summary.png."""
    print(f"\n[INFO] Computing SHAP values for best tree model: {model_name}...")
    preprocessor = best_pipe.named_steps["preprocessor"]
    model = best_pipe.named_steps["classifier"]

    # Stratified/random sample of 2,500 test instances for crisp visualization
    sample_n = min(2500, len(X_test))
    X_sample = X_test.sample(n=sample_n, random_state=RANDOM_STATE)
    X_trans = preprocessor.transform(X_sample)
    raw_names = preprocessor.get_feature_names_out()
    feat_names = clean_feature_names(raw_names)

    # Compute exact TreeSHAP values
    try:
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(X_trans)
        if isinstance(shap_values, list):
            shap_values = shap_values[1]
        elif shap_values.ndim == 3:
            shap_values = shap_values[:, :, 1]
    except Exception as exc:
        print(f"[WARN] Direct shap.TreeExplainer raised ({exc}); using native XGBoost exact TreeSHAP (pred_contribs=True).")
        booster = model.get_booster()
        dmat = xgb.DMatrix(X_trans)
        contribs = booster.predict(dmat, pred_contribs=True)
        # Last column is bias term; drop it to obtain per-feature SHAP values
        shap_values = contribs[:, :-1]

    # Export Top-15 Mean |SHAP| Importance Table
    mean_abs_shap = np.abs(shap_values).mean(axis=0)
    shap_df = (
        pd.DataFrame({"Feature": feat_names, "Mean_Abs_SHAP": mean_abs_shap})
        .sort_values("Mean_Abs_SHAP", ascending=False)
        .head(15)
        .reset_index(drop=True)
    )
    shap_df["Mean_Abs_SHAP"] = shap_df["Mean_Abs_SHAP"].round(4)
    shap_df.to_csv(TABLE_DIR / "shap_feature_importance.csv", index=False)
    with open(TABLE_DIR / "shap_feature_importance.md", "w", encoding="utf-8") as f:
        f.write(shap_df.to_markdown(index=False) + "\n")

    print("[INFO] Top 15 Features by Mean |SHAP|:")
    print(shap_df.to_string(index=False))

    # Plot SHAP Beeswarm Summary (Top 15 features)
    fig = plt.figure(figsize=(10.5, 6.8))
    shap.summary_plot(
        shap_values,
        features=X_trans,
        feature_names=feat_names,
        max_display=15,
        show=False,
        plot_size=None,
    )
    plt.title(
        f"SHAP Summary Plot: Top 15 Drivers of >$50K Income Predictions ({model_name})",
        fontsize=12.5,
        fontweight="bold",
        pad=14,
    )
    plt.xlabel("SHAP Value (Impact on Log-Odds of >$50K Income)", fontsize=10.5, fontweight="bold")

    out_path = FIG_DIR / "fig5_shap_summary.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close("all")
    print(f"[INFO] Saved {out_path}")


def main() -> None:
    train_df = pd.read_csv(DATA_DIR / "train.csv")
    test_df = pd.read_csv(DATA_DIR / "test.csv")

    # Drop census survey weight 'fnlwgt' (not a customer attribute) and target 'income'
    feature_cols = NUMERIC_FEATURES + CATEGORICAL_FEATURES
    X_train, y_train = train_df[feature_cols], train_df["income"]
    X_test, y_test = test_df[feature_cols], test_df["income"]

    perf_df, fitted_pipelines, proba_map = train_and_evaluate(X_train, y_train, X_test, y_test)
    plot_fig4_roc_curves(y_test, proba_map)

    # Identify best tree-based model (XGBoost or Random Forest)
    tree_candidates = perf_df[perf_df["Model"].isin(["XGBoost", "Random Forest"])]
    best_tree_name = tree_candidates.iloc[0]["Model"]
    best_pipe = fitted_pipelines[best_tree_name]

    # Save best pipeline for Step C fairness audit & mitigation
    model_path = DATA_DIR / "best_model.joblib"
    joblib.dump(best_pipe, model_path)
    print(f"[INFO] Saved best model ({best_tree_name}) to {model_path}")

    compute_and_plot_shap(best_pipe, X_test, best_tree_name)
    print("\n[SUCCESS] Step B (Predictive Modeling & Explainable AI) completed cleanly.")


if __name__ == "__main__":
    main()
