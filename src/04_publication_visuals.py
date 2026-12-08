"""
04_publication_visuals.py
=========================
FEE445 - Data Science and Business Analytics
Project: Business Customer Income Prediction and Algorithmic Fairness

Audits existing figures (fig1-fig7) and generates two publication-ready,
presentation-optimized 300 DPI figures:
  - fig8_model_comparison_dashboard.png
  - fig9_executive_fairness_summary.png
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.patches import Patch

# ---------------------------------------------------------------------------
# Paths & Styling
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
FIG_DIR = PROJECT_ROOT / "outputs" / "figures"
TABLE_DIR = PROJECT_ROOT / "outputs" / "tables"

plt.rcParams.update({
    "figure.dpi": 300,
    "savefig.dpi": 300,
    "figure.facecolor": "white",
    "axes.facecolor": "white",
    "savefig.facecolor": "white",
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans", "Arial", "Helvetica"],
    "axes.edgecolor": "#333333",
    "axes.linewidth": 0.9,
    "axes.titlesize": 13,
    "axes.titleweight": "bold",
    "axes.labelsize": 11.5,
    "axes.labelweight": "bold",
    "xtick.labelsize": 11,
    "ytick.labelsize": 11,
    "legend.fontsize": 10.5,
    "axes.spines.top": False,
    "axes.spines.right": False,
})

# Consistent publication palette
COLOR_NAVY = "#1f4e79"       # Primary / XGBoost / Baseline
COLOR_TEAL = "#1b9e77"       # Mitigated / Random Forest / Positive gain
COLOR_ORANGE = "#d95f02"     # Direct protected attribute / Logistic Regression
COLOR_AMBER = "#e6ab02"      # Gender-encoded proxy variable
COLOR_SLATE = "#6c7a89"      # Neutral / muted comparison


def audit_existing_figures() -> None:
    """Verify fig1 through fig7 exist and are non-empty."""
    expected = [
        "fig1_income_distribution.png",
        "fig2_income_by_demographics.png",
        "fig3_education_occupation_impact.png",
        "fig4_roc_curves.png",
        "fig5_shap_summary.png",
        "fig6_subgroup_disparity.png",
        "fig7_fairness_mitigation_tradeoff.png",
    ]
    print("[INFO] Auditing existing figures (fig1-fig7):")
    missing = []
    for fname in expected:
        fpath = FIG_DIR / fname
        if fpath.exists() and fpath.stat().st_size > 10_000:
            print(f"  [OK] {fname} ({fpath.stat().st_size / 1024:.1f} KB)")
        else:
            print(f"  [MISSING/EMPTY] {fname}")
            missing.append(fname)
    if missing:
        raise FileNotFoundError(f"Missing required figures: {missing}")


def plot_fig8_model_comparison_dashboard() -> None:
    """
    Figure 8: 2-panel dashboard:
      Left  - Model Performance Metrics across Logistic Regression, Random Forest, XGBoost
      Right - Top 10 SHAP Feature Importances highlighting protected & proxy variables
    """
    perf_df = pd.read_csv(TABLE_DIR / "model_performance.csv")
    shap_df = pd.read_csv(TABLE_DIR / "shap_feature_importance.csv").head(10)

    # Order models logically from baseline to strongest
    model_order = ["Logistic Regression", "Random Forest", "XGBoost"]
    perf_df["Model"] = pd.Categorical(perf_df["Model"], categories=model_order, ordered=True)
    perf_df = perf_df.sort_values("Model").reset_index(drop=True)

    fig, axes = plt.subplots(
        1, 2, figsize=(15.8, 6.4), gridspec_kw={"width_ratios": [1.15, 1.0]}
    )

    # ------------------------------------------------------------------
    # Panel A: Model Performance Metrics
    # ------------------------------------------------------------------
    ax0 = axes[0]
    metrics = ["Accuracy", "Precision", "Recall", "F1-Score", "ROC-AUC"]
    x = np.arange(len(metrics))
    w = 0.25
    model_colors = {
        "Logistic Regression": COLOR_ORANGE,
        "Random Forest": COLOR_TEAL,
        "XGBoost": COLOR_NAVY,
    }

    for i, model_name in enumerate(model_order):
        row = perf_df[perf_df["Model"] == model_name].iloc[0]
        vals = [row[m] for m in metrics]
        bars = ax0.bar(
            x + (i - 1) * w,
            vals,
            width=w,
            color=model_colors[model_name],
            label=model_name,
            edgecolor="#222222",
            linewidth=0.7,
        )
        for bar in bars:
            ax0.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + 0.012,
                f"{bar.get_height():.3f}",
                ha="center",
                va="bottom",
                fontsize=8.5,
                fontweight="bold",
                rotation=90,
            )

    ax0.set_xticks(x)
    ax0.set_xticklabels(metrics, fontsize=11, fontweight="bold")
    ax0.set_ylim(0, 1.09)
    ax0.set_ylabel("Score (0.0 – 1.0 Scale)")
    ax0.set_title("A. Predictive Performance Across Classifiers (Test Set)", pad=14)
    ax0.legend(frameon=True, facecolor="white", edgecolor="#cccccc", loc="lower right")
    ax0.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax0.set_axisbelow(True)

    # ------------------------------------------------------------------
    # Panel B: Top 10 SHAP Feature Importances (with Proxy Highlighting)
    # ------------------------------------------------------------------
    ax1 = axes[1]
    shap_plot = shap_df.sort_values("Mean_Abs_SHAP", ascending=True).reset_index(drop=True)

    direct_sensitive = {"Sex: Female"}
    proxy_features = {"Marital Status: Married-civ-spouse", "Relationship: Husband", "Relationship: Wife"}

    bar_colors = []
    for feat in shap_plot["Feature"]:
        if feat in direct_sensitive:
            bar_colors.append(COLOR_ORANGE)
        elif feat in proxy_features:
            bar_colors.append(COLOR_AMBER)
        else:
            bar_colors.append(COLOR_NAVY)

    bars1 = ax1.barh(
        shap_plot["Feature"],
        shap_plot["Mean_Abs_SHAP"],
        color=bar_colors,
        height=0.66,
        edgecolor="#222222",
        linewidth=0.7,
    )

    for bar, val in zip(bars1, shap_plot["Mean_Abs_SHAP"]):
        ax1.text(
            bar.get_width() + 0.02,
            bar.get_y() + bar.get_height() / 2,
            f"{val:.4f}",
            ha="left",
            va="center",
            fontsize=10,
            fontweight="bold",
            color="#222222",
        )

    ax1.set_xlim(0, shap_plot["Mean_Abs_SHAP"].max() * 1.24)
    ax1.set_xlabel("Mean |SHAP Value| (Impact on >$50K Log-Odds)")
    ax1.set_title("B. Top 10 XGBoost SHAP Drivers & Proxy Variables", pad=14)
    ax1.xaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax1.set_axisbelow(True)

    legend_handles = [
        Patch(facecolor=COLOR_NAVY, edgecolor="#222222", label="Socioeconomic / Career Feature"),
        Patch(facecolor=COLOR_AMBER, edgecolor="#222222", label="Gender-Correlated Proxy Variable"),
        Patch(facecolor=COLOR_ORANGE, edgecolor="#222222", label="Direct Protected Attribute (Sex)"),
    ]
    ax1.legend(handles=legend_handles, frameon=True, facecolor="white", edgecolor="#cccccc", loc="lower right", fontsize=9.5)

    fig.suptitle(
        "Model Performance Benchmark & Explainable AI (SHAP) Proxy Risk Dashboard",
        fontsize=14.5,
        fontweight="bold",
        y=1.01,
    )

    out_path = FIG_DIR / "fig8_model_comparison_dashboard.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def plot_fig9_executive_fairness_summary() -> None:
    """
    Figure 9: Presentation-ready Executive Fairness Summary:
      Panel A - Sex: 95.4% EOD reduction (0.0961 -> 0.0044) & 41.6% DPD reduction
                with only -0.92 pp accuracy cost (86.61% -> 85.69%)
      Panel B - Race: White vs. Black TPR gap narrowing from 14.76 pp to 3.77 pp
                under Equalized Odds (-0.46 pp accuracy cost)
    """
    fair_df = pd.read_csv(TABLE_DIR / "fairness_comparison.csv")
    race_before = pd.read_csv(TABLE_DIR / "subgroup_metrics_race.csv").set_index("Race")
    race_after = pd.read_csv(TABLE_DIR / "subgroup_metrics_race_after_eo.csv").set_index("race")

    sex_base = fair_df[(fair_df["Sensitive Attribute"] == "Sex") & (fair_df["Model Stage"] == "Baseline (Unmitigated)")].iloc[0]
    sex_eo = fair_df[(fair_df["Sensitive Attribute"] == "Sex") & (fair_df["Model Stage"] == "Mitigated (Equalized Odds)")].iloc[0]

    fig, axes = plt.subplots(1, 2, figsize=(15.4, 6.2))

    # ------------------------------------------------------------------
    # Panel A: Sex — Accuracy vs. Disparity (Before vs. After EO)
    # ------------------------------------------------------------------
    ax0 = axes[0]
    cats_a = ["Overall\nAccuracy (%)", "Demographic Parity\nDiff — DPD (%)", "Equalized Odds\nDiff — EOD (%)"]
    base_vals_a = [sex_base["Accuracy"] * 100, sex_base["DPD"] * 100, sex_base["EOD"] * 100]
    eo_vals_a = [sex_eo["Accuracy"] * 100, sex_eo["DPD"] * 100, sex_eo["EOD"] * 100]

    x0 = np.arange(len(cats_a))
    w = 0.34
    b0_base = ax0.bar(x0 - w / 2, base_vals_a, width=w, color=COLOR_NAVY, label="Baseline XGBoost", edgecolor="#222222", linewidth=0.8)
    b0_eo = ax0.bar(x0 + w / 2, eo_vals_a, width=w, color=COLOR_TEAL, label="After Equalized Odds Mitigation", edgecolor="#222222", linewidth=0.8)

    for bars in (b0_base, b0_eo):
        for bar in bars:
            ax0.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + 1.4,
                f"{bar.get_height():.2f}%",
                ha="center",
                va="bottom",
                fontsize=10,
                fontweight="bold",
            )

    # Executive callout boxes
    ax0.annotate(
        "-0.92 pp\nAccuracy Cost",
        xy=(0 + w / 2, eo_vals_a[0] + 6.5),
        xytext=(0.0, 100.5),
        ha="center",
        fontsize=9.5,
        fontweight="bold",
        color="#1f4e79",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#eef4fa", edgecolor="#1f4e79", lw=1.0),
    )
    ax0.annotate(
        "-41.6% DPD",
        xy=(1 + w / 2, eo_vals_a[1] + 5.5),
        xytext=(1.0, 32.0),
        ha="center",
        fontsize=9.5,
        fontweight="bold",
        color="#146c52",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#eaf7f2", edgecolor="#1b9e77", lw=1.0),
    )
    ax0.annotate(
        "-95.4% EOD\n(0.0961 → 0.0044)",
        xy=(2 + w / 2, eo_vals_a[2] + 5.5),
        xytext=(2.0, 30.0),
        ha="center",
        fontsize=9.5,
        fontweight="bold",
        color="#146c52",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#eaf7f2", edgecolor="#1b9e77", lw=1.2),
        arrowprops=dict(arrowstyle="->", color="#1b9e77", lw=1.3),
    )

    ax0.set_xticks(x0)
    ax0.set_xticklabels(cats_a, fontsize=11, fontweight="bold")
    ax0.set_ylim(0, 113)
    ax0.set_ylabel("Percentage (%)")
    ax0.set_title("A. Sex Mitigation: Near-Zero Error Disparity at <1% Cost", pad=14)
    ax0.legend(frameon=True, facecolor="white", edgecolor="#cccccc", loc="upper right")
    ax0.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax0.set_axisbelow(True)

    # ------------------------------------------------------------------
    # Panel B: Race — White vs. Black True Positive Rate (Recall) Gap
    # ------------------------------------------------------------------
    ax1 = axes[1]
    groups_b = ["Before Mitigation\n(Baseline XGBoost)", "After Mitigation\n(Equalized Odds)"]
    white_tpr = [race_before.loc["White", "TPR"] * 100, race_after.loc["White", "TPR"] * 100]
    black_tpr = [race_before.loc["Black", "TPR"] * 100, race_after.loc["Black", "TPR"] * 100]

    x1 = np.arange(len(groups_b))
    b1_w = ax1.bar(x1 - w / 2, white_tpr, width=w, color=COLOR_NAVY, label="White Subgroup (n = 7,779)", edgecolor="#222222", linewidth=0.8)
    b1_b = ax1.bar(x1 + w / 2, black_tpr, width=w, color=COLOR_ORANGE, label="Black Subgroup (n = 838)", edgecolor="#222222", linewidth=0.8)

    for bars in (b1_w, b1_b):
        for bar in bars:
            ax1.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + 1.3,
                f"{bar.get_height():.2f}%",
                ha="center",
                va="bottom",
                fontsize=10.5,
                fontweight="bold",
            )

    # Gap callouts
    gap_before = white_tpr[0] - black_tpr[0]
    gap_after = white_tpr[1] - black_tpr[1]
    ax1.annotate(
        f"TPR Gap: {gap_before:.2f} pp",
        xy=(0, 74.5),
        xytext=(0, 82.0),
        ha="center",
        fontsize=10,
        fontweight="bold",
        color="#a63603",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#fff2e8", edgecolor="#d95f02", lw=1.1),
    )
    ax1.annotate(
        f"TPR Gap: {gap_after:.2f} pp\n(-74.5% Gap Reduction)",
        xy=(1, 75.5),
        xytext=(1, 83.5),
        ha="center",
        fontsize=10,
        fontweight="bold",
        color="#146c52",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#eaf7f2", edgecolor="#1b9e77", lw=1.2),
    )

    ax1.set_xticks(x1)
    ax1.set_xticklabels(groups_b, fontsize=11, fontweight="bold")
    ax1.set_ylim(0, 102)
    ax1.set_ylabel("True Positive Rate / Recall (%)")
    ax1.set_title("B. Race Mitigation: Closing the White–Black Recall Gap", pad=14)
    ax1.legend(frameon=True, facecolor="white", edgecolor="#cccccc", loc="lower right")
    ax1.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax1.set_axisbelow(True)

    fig.text(
        0.5, -0.02,
        "Note: Equalized Odds on Race incurs -0.46 pp accuracy cost (86.61% → 86.15%). Under Demographic Parity across all 5 racial groups, overall DPD drops 39.7% (0.2118 → 0.1278) and EOD drops 46.4% (0.4306 → 0.2309) at -0.25 pp accuracy cost.",
        ha="center",
        fontsize=9.2,
        style="italic",
        color="#444444",
    )

    fig.suptitle(
        "Executive Fairness Summary: Quantifying the Accuracy–Fairness Trade-Off",
        fontsize=14.5,
        fontweight="bold",
        y=1.02,
    )

    out_path = FIG_DIR / "fig9_executive_fairness_summary.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def main() -> None:
    audit_existing_figures()
    plot_fig8_model_comparison_dashboard()
    plot_fig9_executive_fairness_summary()
    print("\n[SUCCESS] Publication visuals (fig8 & fig9) generated and audited cleanly.")


if __name__ == "__main__":
    main()
