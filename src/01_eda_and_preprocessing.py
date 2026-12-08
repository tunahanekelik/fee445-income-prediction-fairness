"""
01_eda_and_preprocessing.py
===========================
FEE445 - Data Science and Business Analytics
Project: Business Customer Income Prediction and Algorithmic Fairness

Step A: Programmatic data loading (UCI Adult / Census Income Dataset),
data cleaning, stratified 80/20 train-test split, summary statistics,
and publication-grade (300 DPI) Exploratory Data Analysis visualizations.
"""

from pathlib import Path
import warnings
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.datasets import fetch_openml
from sklearn.model_selection import train_test_split

warnings.filterwarnings("ignore")

# ---------------------------------------------------------------------------
# Configuration & Paths
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
FIG_DIR = PROJECT_ROOT / "outputs" / "figures"
TABLE_DIR = PROJECT_ROOT / "outputs" / "tables"

for d in (DATA_DIR, FIG_DIR, TABLE_DIR):
    d.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

# Publication-grade Matplotlib styling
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

PALETTE_PRIMARY = "#1f4e79"     # Deep academic navy
PALETTE_ACCENT = "#d95f02"      # Warm amber-orange
PALETTE_MUTED = "#7a8b99"       # Slate gray
PALETTE_TEAL = "#1b9e77"        # Teal green


def load_adult_dataset() -> pd.DataFrame:
    """Fetch the UCI Adult Income dataset via OpenML (v2) with UCI fallback."""
    print("[INFO] Fetching UCI Adult / Census Income dataset via OpenML...")
    try:
        adult = fetch_openml(name="adult", version=2, as_frame=True, parser="auto")
        df = adult.frame.copy()
        # Rename target column consistently to 'income'
        if "class" in df.columns:
            df = df.rename(columns={"class": "income"})
        print(f"[INFO] Loaded OpenML Adult v2 dataset: {df.shape[0]:,} rows, {df.shape[1]} columns.")
    except Exception as exc:
        print(f"[WARN] OpenML fetch failed ({exc}); falling back to UCI repository...")
        col_names = [
            "age", "workclass", "fnlwgt", "education", "education-num",
            "marital-status", "occupation", "relationship", "race", "sex",
            "capital-gain", "capital-loss", "hours-per-week", "native-country", "income"
        ]
        train_url = "https://archive.ics.uci.edu/ml/machine-learning-databases/adult/adult.data"
        test_url = "https://archive.ics.uci.edu/ml/machine-learning-databases/adult/adult.test"
        df_tr = pd.read_csv(train_url, names=col_names, skipinitialspace=True)
        df_te = pd.read_csv(test_url, names=col_names, skiprows=1, skipinitialspace=True)
        df = pd.concat([df_tr, df_te], ignore_index=True)
        print(f"[INFO] Loaded UCI Adult dataset: {df.shape[0]:,} rows, {df.shape[1]} columns.")

    raw_path = DATA_DIR / "adult_raw.csv"
    df.to_csv(raw_path, index=False)
    print(f"[INFO] Saved raw dataset to {raw_path}")
    return df


def clean_and_split(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Clean strings, handle missing values ('?' / NaN), standardize target, and split 80/20."""
    df = df.copy()
    raw_rows = len(df)

    # Convert categorical columns to object/string for clean stripping & replacement
    for col in df.columns:
        if df[col].dtype.name in ("category", "object", "string"):
            df[col] = df[col].astype("object")
            df[col] = df[col].where(df[col].notna(), np.nan)
            df[col] = df[col].apply(lambda x: x.strip() if isinstance(x, str) else x)
            df[col] = df[col].replace({"?": np.nan, "": np.nan})

    # Record missing values per column before dropping
    missing_counts = df.isna().sum()
    missing_df = pd.DataFrame({
        "Feature": missing_counts.index,
        "Missing_Count": missing_counts.values,
        "Missing_Pct": (missing_counts.values / raw_rows * 100).round(2),
    })
    missing_df = missing_df[missing_df["Missing_Count"] > 0].sort_values("Missing_Count", ascending=False)
    print("\n[INFO] Missing values detected ('?' or NaN):")
    print(missing_df.to_string(index=False))

    # Drop incomplete records (standard UCI Adult benchmark protocol)
    df_clean = df.dropna().reset_index(drop=True)
    dropped_rows = raw_rows - len(df_clean)

    # Standardize target variable: <=50K -> 0, >50K -> 1
    df_clean["income"] = (
        df_clean["income"]
        .astype(str)
        .str.replace(".", "", regex=False)
        .str.strip()
        .map({"<=50K": 0, ">50K": 1})
    )
    assert df_clean["income"].isna().sum() == 0, "Unexpected target values encountered."
    df_clean["income"] = df_clean["income"].astype(int)

    # Ensure numeric columns have clean numeric dtypes
    num_cols = ["age", "fnlwgt", "education-num", "capital-gain", "capital-loss", "hours-per-week"]
    for col in num_cols:
        df_clean[col] = pd.to_numeric(df_clean[col], errors="coerce")

    # Save cleaned dataset
    clean_path = DATA_DIR / "adult_clean.csv"
    df_clean.to_csv(clean_path, index=False)

    # Stratified 80/20 train/test split
    train_df, test_df = train_test_split(
        df_clean,
        test_size=0.20,
        stratify=df_clean["income"],
        random_state=RANDOM_STATE,
    )
    train_df.to_csv(DATA_DIR / "train.csv", index=False)
    test_df.to_csv(DATA_DIR / "test.csv", index=False)

    # Save dataset summary table
    summary_rows = [
        {"Metric": "Raw Records", "Value": f"{raw_rows:,}"},
        {"Metric": "Rows Dropped (Missing Values)", "Value": f"{dropped_rows:,} ({dropped_rows / raw_rows * 100:.2f}%)"},
        {"Metric": "Cleaned Records", "Value": f"{len(df_clean):,}"},
        {"Metric": "Training Set (80% Stratified)", "Value": f"{len(train_df):,}"},
        {"Metric": "Test Set (20% Stratified)", "Value": f"{len(test_df):,}"},
        {"Metric": "High-Income (>50K) Rate — Overall", "Value": f"{df_clean['income'].mean() * 100:.2f}%"},
        {"Metric": "High-Income (>50K) Rate — Male", "Value": f"{df_clean.loc[df_clean['sex'] == 'Male', 'income'].mean() * 100:.2f}%"},
        {"Metric": "High-Income (>50K) Rate — Female", "Value": f"{df_clean.loc[df_clean['sex'] == 'Female', 'income'].mean() * 100:.2f}%"},
    ]
    summary_df = pd.DataFrame(summary_rows)
    summary_df.to_csv(TABLE_DIR / "dataset_summary.csv", index=False)
    with open(TABLE_DIR / "dataset_summary.md", "w", encoding="utf-8") as f:
        f.write(summary_df.to_markdown(index=False) + "\n")

    print(f"\n[INFO] Cleaned dataset: {len(df_clean):,} rows (dropped {dropped_rows:,}).")
    print(f"[INFO] Train: {len(train_df):,} | Test: {len(test_df):,}")
    print(f"[INFO] Overall >50K rate: {df_clean['income'].mean() * 100:.2f}%")
    return df_clean, train_df, test_df


def plot_fig1_income_distribution(df: pd.DataFrame) -> None:
    """Figure 1: Overall Target Distribution (<=50K vs >50K)."""
    counts = df["income"].value_counts().sort_index()
    total = len(df)
    labels = ["<= $50K (Class 0)", "> $50K (Class 1)"]
    values = [counts[0], counts[1]]
    pcts = [v / total * 100 for v in values]

    fig, ax = plt.subplots(figsize=(7.5, 5.0))
    colors = [PALETTE_MUTED, PALETTE_PRIMARY]
    bars = ax.bar(labels, values, color=colors, width=0.52, edgecolor="#222222", linewidth=0.8)

    for bar, val, pct in zip(bars, values, pcts):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height() + total * 0.015,
            f"{val:,}\n({pct:.1f}%)",
            ha="center",
            va="bottom",
            fontsize=11,
            fontweight="bold",
            color="#222222",
        )

    ax.set_ylim(0, max(values) * 1.18)
    ax.set_ylabel("Number of Individuals")
    ax.set_title("Target Variable Distribution: Annual Income Class", pad=16)
    ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax.set_axisbelow(True)
    ax.text(
        0.5, -0.13,
        f"Source: UCI Adult / Census Income Dataset (Cleaned N = {total:,}). Class imbalance ratio ≈ {values[0]/values[1]:.2f}:1.",
        transform=ax.transAxes,
        ha="center",
        fontsize=9,
        color="#555555",
        style="italic",
    )

    out_path = FIG_DIR / "fig1_income_distribution.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def plot_fig2_income_by_demographics(df: pd.DataFrame) -> None:
    """Figure 2: High-income (>50K) rate broken down by Sex and Race."""
    overall_rate = df["income"].mean() * 100

    sex_stats = (
        df.groupby("sex")["income"]
        .agg(["mean", "count"])
        .assign(pct=lambda x: x["mean"] * 100)
        .sort_values("pct", ascending=False)
    )
    race_stats = (
        df.groupby("race")["income"]
        .agg(["mean", "count"])
        .assign(pct=lambda x: x["mean"] * 100)
        .sort_values("pct", ascending=True)
    )

    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.4), gridspec_kw={"width_ratios": [1, 1.45]})

    # Panel A: By Sex
    ax0 = axes[0]
    sex_colors = [PALETTE_PRIMARY, PALETTE_ACCENT]
    bars0 = ax0.bar(sex_stats.index, sex_stats["pct"], color=sex_colors, width=0.5, edgecolor="#222222", linewidth=0.8)
    ax0.axhline(overall_rate, color="#444444", linestyle="--", linewidth=1.2, label=f"Dataset Avg ({overall_rate:.1f}%)")
    for bar, (_, row) in zip(bars0, sex_stats.iterrows()):
        ax0.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height() + 0.9,
            f"{row['pct']:.1f}%\n(n={int(row['count']):,})",
            ha="center",
            va="bottom",
            fontsize=10,
            fontweight="bold",
        )
    ax0.set_ylim(0, 40)
    ax0.set_ylabel("High-Income (> $50K) Rate (%)")
    ax0.set_title("A. High-Income Rate by Sex", pad=12)
    ax0.legend(frameon=False, loc="upper right")
    ax0.yaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax0.set_axisbelow(True)

    # Panel B: By Race
    ax1 = axes[1]
    race_colors = [PALETTE_PRIMARY if p >= overall_rate else PALETTE_MUTED for p in race_stats["pct"]]
    bars1 = ax1.barh(race_stats.index, race_stats["pct"], color=race_colors, height=0.58, edgecolor="#222222", linewidth=0.8)
    ax1.axvline(overall_rate, color="#444444", linestyle="--", linewidth=1.2, label=f"Dataset Avg ({overall_rate:.1f}%)")
    for bar, (_, row) in zip(bars1, race_stats.iterrows()):
        ax1.text(
            bar.get_width() + 0.6,
            bar.get_y() + bar.get_height() / 2,
            f"{row['pct']:.1f}%  (n={int(row['count']):,})",
            ha="left",
            va="center",
            fontsize=9.5,
            fontweight="bold",
        )
    ax1.set_xlim(0, 42)
    ax1.set_xlabel("High-Income (> $50K) Rate (%)")
    ax1.set_title("B. High-Income Rate by Race", pad=12)
    ax1.legend(frameon=False, loc="lower right")
    ax1.xaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax1.set_axisbelow(True)

    fig.suptitle(
        "Historical Demographic Disparities in Observed High-Income (> $50K) Rates",
        fontsize=14,
        fontweight="bold",
        y=1.02,
    )

    out_path = FIG_DIR / "fig2_income_by_demographics.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")

    # Log demographic rates for report accuracy
    print("\n[INFO] Observed >50K rates by Sex:")
    print(sex_stats[["count", "pct"]].round(2).to_string())
    print("\n[INFO] Observed >50K rates by Race:")
    print(race_stats[["count", "pct"]].round(2).to_string())


def plot_fig3_education_occupation_impact(df: pd.DataFrame) -> None:
    """Figure 3: High-income (>50K) rate across Education levels and Occupations."""
    overall_rate = df["income"].mean() * 100

    edu_stats = (
        df.groupby("education")["income"]
        .agg(["mean", "count"])
        .assign(pct=lambda x: x["mean"] * 100)
        .sort_values("pct", ascending=True)
    )
    occ_stats = (
        df.groupby("occupation")["income"]
        .agg(["mean", "count"])
        .assign(pct=lambda x: x["mean"] * 100)
        .sort_values("pct", ascending=True)
    )

    fig, axes = plt.subplots(1, 2, figsize=(15.5, 6.8))

    # Panel A: Education
    ax0 = axes[0]
    edu_colors = [PALETTE_PRIMARY if p >= overall_rate else "#9bb1c4" for p in edu_stats["pct"]]
    bars0 = ax0.barh(edu_stats.index, edu_stats["pct"], color=edu_colors, height=0.68, edgecolor="#222222", linewidth=0.6)
    ax0.axvline(overall_rate, color=PALETTE_ACCENT, linestyle="--", linewidth=1.3, label=f"Overall Avg ({overall_rate:.1f}%)")
    for bar, (_, row) in zip(bars0, edu_stats.iterrows()):
        ax0.text(
            bar.get_width() + 0.9,
            bar.get_y() + bar.get_height() / 2,
            f"{row['pct']:.1f}%",
            ha="left",
            va="center",
            fontsize=8.8,
            fontweight="bold",
        )
    ax0.set_xlim(0, 88)
    ax0.set_xlabel("High-Income (> $50K) Rate (%)")
    ax0.set_title("A. High-Income Rate by Education Level", pad=12)
    ax0.legend(frameon=False, loc="lower right")
    ax0.xaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax0.set_axisbelow(True)

    # Panel B: Occupation
    ax1 = axes[1]
    occ_colors = [PALETTE_TEAL if p >= overall_rate else "#a6c4bc" for p in occ_stats["pct"]]
    bars1 = ax1.barh(occ_stats.index, occ_stats["pct"], color=occ_colors, height=0.68, edgecolor="#222222", linewidth=0.6)
    ax1.axvline(overall_rate, color=PALETTE_ACCENT, linestyle="--", linewidth=1.3, label=f"Overall Avg ({overall_rate:.1f}%)")
    for bar, (_, row) in zip(bars1, occ_stats.iterrows()):
        ax1.text(
            bar.get_width() + 0.8,
            bar.get_y() + bar.get_height() / 2,
            f"{row['pct']:.1f}%",
            ha="left",
            va="center",
            fontsize=8.8,
            fontweight="bold",
        )
    ax1.set_xlim(0, 60)
    ax1.set_xlabel("High-Income (> $50K) Rate (%)")
    ax1.set_title("B. High-Income Rate by Occupation", pad=12)
    ax1.legend(frameon=False, loc="lower right")
    ax1.xaxis.grid(True, linestyle="--", alpha=0.45, color="#cccccc")
    ax1.set_axisbelow(True)

    fig.suptitle(
        "Socioeconomic Drivers of High Income (> $50K): Education and Occupation",
        fontsize=14,
        fontweight="bold",
        y=1.01,
    )

    out_path = FIG_DIR / "fig3_education_occupation_impact.png"
    plt.tight_layout()
    plt.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"[INFO] Saved {out_path}")


def main() -> None:
    df_raw = load_adult_dataset()
    df_clean, _, _ = clean_and_split(df_raw)
    plot_fig1_income_distribution(df_clean)
    plot_fig2_income_by_demographics(df_clean)
    plot_fig3_education_occupation_impact(df_clean)
    print("\n[SUCCESS] Step A (EDA and Preprocessing) completed cleanly.")


if __name__ == "__main__":
    main()
