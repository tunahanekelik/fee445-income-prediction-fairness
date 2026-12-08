"""
03_fairness_audit_and_mitigation.py
===================================
FEE445 - Data Science and Business Analytics
Project: Business Customer Income Prediction and Algorithmic Fairness

Step C: Algorithmic fairness audit of the best baseline model across
sensitive attributes ('sex' and 'race') using Fairlearn (MetricFrame,
demographic_parity_difference, equalized_odds_difference), followed by
post-processing bias mitigation (ThresholdOptimizer with Equalized Odds
and Demographic Parity constraints), trade-off evaluation, and 300 DPI
comparison charts.
"""

from pathlib import Path
import warnings
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.metrics import accuracy_score, f1_score, precision_score
from fairlearn.metrics import (
    MetricFrame,
    count,
    demographic_parity_difference,
    equalized_odds_difference,
    false_positive_rate,
    selection_rate,
    true_positive_rate,
)
from fairlearn.postprocessing import ThresholdOptimizer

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
    "legend.fontsize": 9.5,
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

COLOR_NAVY = "#1f4e79"
COLOR_TEAL = "#1b9e77"
COLOR_ORANGE = "#d95f02"
COLOR_PURPLE = "#7570b3"


def audit_subgroups(
    y_true: pd.Series,
    y_pred: np.ndarray,
    sensitive_features: pd.Series,
    attr_name: str,
) -> pd.DataFrame:
    """Compute subgroup fairness metrics via Fairlearn MetricFrame."""
    metrics = {
        "Count": count,
        "Selection Rate": selection_rate,
        "TPR": true_positive_rate,
        "FPR": false_positive_rate,
        "Accuracy": accuracy_score,
        "Precision": lambda yt, yp: precision_score(yt, yp, zero_division=0),
    }
    mf = MetricFrame(
        metrics=metrics,
        y_true=y_true,
        y_pred=y_pred,
        sensitive_features=sensitive_features,
    )
    by_group = mf.by_group.copy()
    by_group["Count"] = by_group["Count"].astype(int)
    for col in ["Selection Rate", "TPR", "FPR", "Accuracy", "Precision"]:
        by_group[col] = by_group[col].round(4)

    by_group = by_group.reset_index().rename(columns={attr_name: attr_name.title()})
    by_group.to_csv(TABLE_DIR / f"subgroup_metrics_{attr_name}.csv", index=False)
    with open(TABLE_DIR / f"subgroup_metrics_{attr_name}.md", "w", encoding="utf-8") as f:
        f.write(by_group.to_markdown(index=False) + "\n")

    print(f"\n[INFO] Baseline Subgroup Metrics by {attr_name.title()}:")
    print(by_group.to_string(index=False))
    return by_group


def evaluate_predictions(
    y_true: pd.Series,
    y_pred: np.ndarray,
    sf: pd.Series,
) -> dict[str, float]:
    """Compute overall accuracy, F1, DPD, and EOD."""
    return {
        "Accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "F1-Score": round(float(f1_score(y_true, y_pred)), 4),
        "DPD": round(float(demographic_parity_difference(y_true, y_pred, sensitive_features=sf)), 4),
        "EOD": round(float(equalized_odds_difference(y_true, y_pred, sensitive_features=sf)), 4),
    }


class Float64EstimatorWrapper(BaseEstimator, ClassifierMixin):
    """Wraps a fitted classifier to ensure float64 probabilities (pandas 3.0 + Fairlearn compatibility)."""

    def __init__(self, estimator):
        self.estimator = estimator
        self.classes_ = getattr(estimator, "classes_", np.array([0, 1]))

    def fit(self, X, y=None):
        return self

    def predict(self, X):
        return self.estimator.predict(X)

    def predict_proba(self, X):
        return np.asarray(self.estimator.predict_proba(X), dtype=np.float64)


def run_threshold_mitigation(
    estimator,
    X_train: pd.DataFrame,
    y_train: pd.Series,
    sf_train: pd.Series,
    X_test: pd.DataFrame,
    sf_test: pd.Series,
    constraint: str,
) -> np.ndarray:
    """Apply Fairlearn ThresholdOptimizer post-processing."""
    wrapped_estimator = Float64EstimatorWrapper(estimator)
    postproc = ThresholdOptimizer(
        estimator=wrapped_estimator,
        constraints=constraint,
        objective="accuracy_score",
        predict_method="predict_proba",
        prefit=True,
    )
    postproc.fit(X_train, y_train, sensitive_features=sf_train)
    y_pred_mit = postproc.predict(
        X_test,
        sensitive_features=sf_test,
        random_state=RANDOM_STATE,
    )
    return y_pred_mit


def plot_fig6_subgroup_disparity(
    sex_df: pd.DataFrame, race_df: pd.DataFrame
) -> None:
    """Figure 6: Selection Rate and TPR across Sex and Race before mitigation."""
    fig, axes = plt.subplots(1, 2, figsize=(14.0, 5.6), gridspec_kw={"width_ratios": [1, 1.55]})

    # Panel A: Sex
    ax0 = axes[0]
    sex_sorted = sex_df.sort_values("Selection Rate", ascending=False)
    x0 = np.arange(len(sex_sorted))
    w = 0.34
    b1 = ax0.bar(x0 - w / 2, sex_sorted["Selection Rate"] * 100, width=w, color=COLOR_NAVY, label="Selection Rate (Predicted >$50K)", edgecolor="#222222", linewidth=0.7)
    b2 = ax0.bar(x0 + w / 2, sex_sorted["TPR"] * 100, width=w, color=COLOR_ORANGE, label="True Positive Rate (Recall)", edgecolor="#222222", linewidth=0.7)
    for bars in (b1, b2):
        for bar in bars:
            ax0.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + 1.2,
                f"{bar.get_height():.1f}%",
                ha="center", va="bottom", fontsize=9.5, fontweight="bold",
            )
    ax0.set_xticks(x0)
    ax0.set_xticklabels(sex_sorted["Sex"])
    ax0.set_ylim(0, 82)
    ax0.set_ylabel("Rate (%)")
    ax0.set_title("A. Baseline Disparities by Sex", pad=12)
    ax0.legend(frameon=False, loc="upper right")
    ax0.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax0.set_axisbelow(True)

    # Panel B: Race
    ax1 = axes[1]
    race_sorted = race_df.sort_values("Selection Rate", ascending=False)
    x1 = np.arange(len(race_sorted))
    b3 = ax1.bar(x1 - w / 2, race_sorted["Selection Rate"] * 100, width=w, color=COLOR_NAVY, label="Selection Rate (Predicted >$50K)", edgecolor="#222222", linewidth=0.7)
    b4 = ax1.bar(x1 + w / 2, race_sorted["TPR"] * 100, width=w, color=COLOR_ORANGE, label="True Positive Rate (Recall)", edgecolor="#222222", linewidth=0.7)
    for bars in (b3, b4):
        for bar in bars:
            ax1.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + 1.2,
                f"{bar.get_height():.1f}%",
                ha="center", va="bottom", fontsize=8.5, fontweight="bold",
            )
    ax1.set_xticks(x1)
    ax1.set_xticklabels(race_sorted["Race"], rotation=15, ha="right")
    ax1.set_ylim(0, 82)
    ax1.set_ylabel("Rate (%)")
    ax1.set_title("B. Baseline Disparities by Race", pad=12)
    ax1.legend(frameon=False, loc="upper right")
    ax1.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax1.set_axisbelow(True)

    fig.suptitle(
        "Algorithmic Fairness Audit: Baseline XGBoost Subgroup Disparities (Before Mitigation)",
        fontsize=14,
        fontweight="bold",
        y=1.02,
    )

    out_path = FIG_DIR / "fig6_subgroup_disparity.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def plot_fig7_mitigation_tradeoff(comp_df: pd.DataFrame) -> None:
    """Figure 7: Before vs. After Mitigation — Accuracy, DPD, and EOD trade-off."""
    fig, axes = plt.subplots(1, 2, figsize=(14.5, 5.8))
    metrics_to_plot = ["Accuracy", "DPD", "EOD"]
    metric_labels = ["Accuracy\n(Higher = Better)", "Demographic Parity\nDiff (Lower = Fairer)", "Equalized Odds\nDiff (Lower = Fairer)"]
    stage_colors = {
        "Baseline (Unmitigated)": COLOR_NAVY,
        "Mitigated (Equalized Odds)": COLOR_TEAL,
        "Mitigated (Demographic Parity)": COLOR_ORANGE,
    }

    for ax, attr, panel_title in zip(
        axes,
        ["Sex", "Race"],
        ["A. Bias Mitigation Trade-off: Sex", "B. Bias Mitigation Trade-off: Race"],
    ):
        sub = comp_df[comp_df["Sensitive Attribute"] == attr]
        x = np.arange(len(metrics_to_plot))
        w = 0.25
        stages = [
            "Baseline (Unmitigated)",
            "Mitigated (Equalized Odds)",
            "Mitigated (Demographic Parity)",
        ]
        for i, stage in enumerate(stages):
            row = sub[sub["Model Stage"] == stage].iloc[0]
            vals = [row[m] for m in metrics_to_plot]
            bars = ax.bar(
                x + (i - 1) * w,
                vals,
                width=w,
                color=stage_colors[stage],
                label=stage,
                edgecolor="#222222",
                linewidth=0.7,
            )
            for bar in bars:
                ax.text(
                    bar.get_x() + bar.get_width() / 2,
                    bar.get_height() + 0.015,
                    f"{bar.get_height():.3f}",
                    ha="center",
                    va="bottom",
                    fontsize=8.5,
                    fontweight="bold",
                )

        ax.set_xticks(x)
        ax.set_xticklabels(metric_labels)
        ax.set_ylim(0, 1.05)
        ax.set_ylabel("Metric Value (0 to 1 Scale)")
        ax.set_title(panel_title, pad=12)
        ax.legend(frameon=True, facecolor="white", edgecolor="#dddddd", loc="upper right")
        ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
        ax.set_axisbelow(True)

    fig.suptitle(
        "Accuracy vs. Fairness Trade-off: Post-Processing Mitigation via ThresholdOptimizer",
        fontsize=14,
        fontweight="bold",
        y=1.02,
    )

    out_path = FIG_DIR / "fig7_fairness_mitigation_tradeoff.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def main() -> None:
    train_df = pd.read_csv(DATA_DIR / "train.csv")
    test_df = pd.read_csv(DATA_DIR / "test.csv")
    best_pipe = joblib.load(DATA_DIR / "best_model.joblib")

    feature_cols = NUMERIC_FEATURES + CATEGORICAL_FEATURES
    X_train, y_train = train_df[feature_cols], train_df["income"]
    X_test, y_test = test_df[feature_cols], test_df["income"]

    # Baseline predictions on test set
    y_pred_base = best_pipe.predict(X_test)

    # Audit baseline across Sex and Race
    sex_subgroup_df = audit_subgroups(y_test, y_pred_base, test_df["sex"], "sex")
    race_subgroup_df = audit_subgroups(y_test, y_pred_base, test_df["race"], "race")

    # Plot Figure 6 (Baseline Subgroup Disparities)
    plot_fig6_subgroup_disparity(sex_subgroup_df, race_subgroup_df)

    # Bias Mitigation via ThresholdOptimizer (Equalized Odds & Demographic Parity)
    comparison_rows = []
    for attr_col, attr_label in [("sex", "Sex"), ("race", "Race")]:
        sf_train = train_df[attr_col]
        sf_test = test_df[attr_col]

        # 1. Baseline
        base_m = evaluate_predictions(y_test, y_pred_base, sf_test)
        comparison_rows.append({
            "Sensitive Attribute": attr_label,
            "Model Stage": "Baseline (Unmitigated)",
            **base_m,
            "Accuracy Delta": 0.0000,
        })

        # 2. Equalized Odds Mitigation
        print(f"\n[INFO] Applying ThresholdOptimizer (equalized_odds) for '{attr_col}'...")
        y_pred_eo = run_threshold_mitigation(
            best_pipe, X_train, y_train, sf_train, X_test, sf_test, constraint="equalized_odds"
        )
        eo_m = evaluate_predictions(y_test, y_pred_eo, sf_test)
        comparison_rows.append({
            "Sensitive Attribute": attr_label,
            "Model Stage": "Mitigated (Equalized Odds)",
            **eo_m,
            "Accuracy Delta": round(eo_m["Accuracy"] - base_m["Accuracy"], 4),
        })

        # 3. Demographic Parity Mitigation
        print(f"[INFO] Applying ThresholdOptimizer (demographic_parity) for '{attr_col}'...")
        y_pred_dp = run_threshold_mitigation(
            best_pipe, X_train, y_train, sf_train, X_test, sf_test, constraint="demographic_parity"
        )
        dp_m = evaluate_predictions(y_test, y_pred_dp, sf_test)
        comparison_rows.append({
            "Sensitive Attribute": attr_label,
            "Model Stage": "Mitigated (Demographic Parity)",
            **dp_m,
            "Accuracy Delta": round(dp_m["Accuracy"] - base_m["Accuracy"], 4),
        })

        # Also save post-mitigation subgroup metrics for Equalized Odds
        audit_subgroups(y_test, y_pred_eo, sf_test, f"{attr_col}_after_eo")

    comp_df = pd.DataFrame(comparison_rows)
    comp_df.to_csv(TABLE_DIR / "fairness_comparison.csv", index=False)
    with open(TABLE_DIR / "fairness_comparison.md", "w", encoding="utf-8") as f:
        f.write(comp_df.to_markdown(index=False) + "\n")

    print("\n[INFO] Fairness Audit & Mitigation Comparison (Before vs. After):")
    print(comp_df.to_string(index=False))

    # Plot Figure 7 (Trade-off comparison)
    plot_fig7_mitigation_tradeoff(comp_df)
    print("\n[SUCCESS] Step C (Fairness Audit & Mitigation) completed cleanly.")


if __name__ == "__main__":
    main()
