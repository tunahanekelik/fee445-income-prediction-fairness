# Business Customer Income Prediction and Algorithmic Fairness

An end-to-end Machine Learning, Explainable AI (SHAP), and Algorithmic Fairness (Fairlearn) pipeline built on the **UCI Adult / Census Income Dataset** for **FEE445 — Data Science and Business Analytics**.

This project demonstrates how to predict customer income brackets (`<= $50K` vs. `> $50K`), diagnose direct and proxy demographic bias via TreeSHAP, audit subgroup disparities across **sex** and **race**, and apply post-processing bias mitigation (`ThresholdOptimizer`) while quantifying the **Accuracy vs. Fairness trade-off**.

---

## Project Structure

```text
.
├── src/
│   ├── 01_eda_and_preprocessing.py       # Data fetch (OpenML/UCI), cleaning, 80/20 split, EDA charts (fig1–fig3)
│   ├── 02_modeling_and_xai.py            # ColumnTransformer pipeline, LR/RF/XGBoost training, ROC & SHAP (fig4–fig5)
│   ├── 03_fairness_audit_and_mitigation.py # Fairlearn MetricFrame audit & ThresholdOptimizer mitigation (fig6–fig7)
│   └── 04_publication_visuals.py         # Executive dashboard & trade-off summary charts (fig8–fig9)
├── requirements.txt                      # Python dependencies
├── .gitignore
└── README.md
```

> **Note:** Running the pipeline automatically creates `data/` (downloaded raw/cleaned datasets and saved model) and `outputs/` (`figures/` at 300 DPI and `tables/` in `.csv` & `.md`).

---

## Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/tunahanekelik/fee445-income-prediction-fairness.git
cd fee445-income-prediction-fairness
```

### 2. Create a Virtual Environment (Recommended)

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

---

## How to Run the Full Pipeline

Execute the four modular scripts sequentially from the project root directory:

### Step 1: Data Loading, Cleaning & Exploratory Data Analysis
Fetches the UCI Adult dataset (`version=2` via OpenML, with automatic UCI fallback), removes incomplete rows (`?`/`NaN`), creates an 80/20 stratified split, and generates `fig1`–`fig3` plus `dataset_summary`.
```bash
python src/01_eda_and_preprocessing.py
```

### Step 2: Predictive Modeling & Explainable AI (SHAP)
Builds a leak-free `ColumnTransformer` (`StandardScaler` + `OneHotEncoder`), trains **Logistic Regression**, **Random Forest**, and **XGBoost**, saves the best model (`data/best_model.joblib`), computes exact **TreeSHAP** attributions, and generates `fig4`–`fig5` plus `model_performance` and `shap_feature_importance`.
```bash
python src/02_modeling_and_xai.py
```

### Step 3: Algorithmic Fairness Audit & Post-Processing Mitigation
Audits the baseline XGBoost model across `sex` and `race` using Fairlearn's `MetricFrame`, applies `ThresholdOptimizer` under both **Equalized Odds** and **Demographic Parity** constraints, and generates `fig6`–`fig7` plus `subgroup_metrics_*` and `fairness_comparison`.
```bash
python src/03_fairness_audit_and_mitigation.py
```

### Step 4: Executive & Publication Visuals
Verifies `fig1`–`fig7` and generates the presentation/report dashboard charts (`fig8` and `fig9`) at 300 DPI.
```bash
python src/04_publication_visuals.py
```

### One-Line Full Run

**Windows (PowerShell):**
```powershell
python src/01_eda_and_preprocessing.py; python src/02_modeling_and_xai.py; python src/03_fairness_audit_and_mitigation.py; python src/04_publication_visuals.py
```

**macOS / Linux:**
```bash
python src/01_eda_and_preprocessing.py && python src/02_modeling_and_xai.py && python src/03_fairness_audit_and_mitigation.py && python src/04_publication_visuals.py
```

---

## Generated Outputs

After running all four scripts, the following artifacts are generated locally:

- **`outputs/figures/` (300 DPI `.png`):**
  - `fig1_income_distribution.png` — Overall target class distribution (`<= $50K` vs. `> $50K`)
  - `fig2_income_by_demographics.png` — Historical high-income disparities by `sex` and `race`
  - `fig3_education_occupation_impact.png` — High-income rates across `education` and `occupation`
  - `fig4_roc_curves.png` — ROC curve comparison across Logistic Regression, Random Forest, and XGBoost
  - `fig5_shap_summary.png` — TreeSHAP beeswarm summary of top 15 XGBoost predictors
  - `fig6_subgroup_disparity.png` — Baseline Selection Rate and TPR disparities by `sex` and `race`
  - `fig7_fairness_mitigation_tradeoff.png` — Before vs. After mitigation (Accuracy, DPD, EOD)
  - `fig8_model_comparison_dashboard.png` — Model performance benchmark & SHAP proxy-variable dashboard
  - `fig9_executive_fairness_summary.png` — Executive accuracy–fairness trade-off summary for `sex` and `race`
- **`outputs/tables/` (`.csv` & `.md`):**
  - `dataset_summary`, `model_performance`, `shap_feature_importance`, `subgroup_metrics_sex`, `subgroup_metrics_race`, `subgroup_metrics_sex_after_eo`, `subgroup_metrics_race_after_eo`, `fairness_comparison`

---

## Summary of Key Empirical Results

### Predictive Performance (Test Set, n = 9,045)
| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **XGBoost** | **0.8661** | 0.7645 | **0.6646** | **0.7110** | **0.9270** |
| **Random Forest** | 0.8552 | **0.7804** | 0.5785 | 0.6644 | 0.9129 |
| **Logistic Regression** | 0.8452 | 0.7306 | 0.5950 | 0.6559 | 0.9046 |

### Fairness Mitigation Trade-Off (`ThresholdOptimizer` on XGBoost)
| Sensitive Attribute | Model Stage | Accuracy | F1-Score | DPD | EOD | Accuracy Delta |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Sex** | Baseline (Unmitigated) | 0.8661 | 0.7110 | 0.1800 | 0.0961 | 0.0000 |
| **Sex** | **Mitigated (Equalized Odds)** | **0.8569** | **0.6824** | **0.1052** | **0.0044** | **-0.0092** |
| **Sex** | Mitigated (Demographic Parity) | 0.8454 | 0.6391 | 0.0195 | 0.3503 | -0.0207 |
| **Race** | Baseline (Unmitigated) | 0.8661 | 0.7110 | 0.2118 | 0.4306 | 0.0000 |
| **Race** | Mitigated (Equalized Odds) | 0.8615 | 0.7100 | 0.1916 | 0.5128 | -0.0046 |
| **Race** | **Mitigated (Demographic Parity)** | **0.8636** | **0.7056** | **0.1278** | **0.2309** | **-0.0025** |

- **Sex:** Equalized Odds post-processing reduces **EOD by 95.4%** (`0.0961` → `0.0044`) and **DPD by 41.6%** for only **-0.92 pp** accuracy loss.
- **Race:** Equalized Odds narrows the **White–Black TPR gap by 74.5%** (`14.76 pp` → `3.77 pp`), while Demographic Parity lowers overall racial **DPD by 39.7%** and **EOD by 46.4%** for only **-0.25 pp** accuracy loss.

---

## Author
**Tunahan Ferramuz Ekelik** — FEE445: Data Science and Business Analytics (December 2026)
