# FairScore AI — Business Customer Income Prediction & Algorithmic Fairness

An end-to-end **Machine Learning**, **Explainable AI (TreeSHAP)**, **Algorithmic Fairness (Fairlearn)**, and interactive **AI Governance Web Studio** built on the **UCI Adult / Census Income Dataset** (`N = 45,222` cleaned records) for **FEE445 — Data Science and Business Analytics**.

This repository unifies a modular four-stage Python analytical pipeline (`src/01`–`04`) with **FairScore AI** (`server.py` + `frontend/`), an offline-capable **FastAPI + Chart.js** web application for real-time *ceteris paribus* counterfactual bias auditing and per-instance TreeSHAP attribution.

---

## Key Highlights

- **Strong Predictive Baseline:** Leak-free `ColumnTransformer` + **XGBoost** pipeline achieves **`0.9270` ROC-AUC**, **`86.61%` Accuracy**, and **`0.7110` F1-Score** on the held-out test set (`n = 9,045`).
- **Proxy Discrimination Diagnosis (TreeSHAP):** Quantitatively proves why *"fairness through unawareness"* (dropping `sex`) fails — `Marital Status: Married-civ-spouse` (`#1`, `Mean |SHAP| = 1.0207`), `Sex: Female` (`#8`, `0.1297`), `Relationship: Husband` (`#10`, `0.1141`), and `Relationship: Wife` (`#14`, `0.0867`) encode direct and proxy gender signals.
- **High-Efficiency Bias Mitigation (`ThresholdOptimizer`):** Calibrating group-specific Equalized Odds decision thresholds (`Male ≈ 0.5673` vs. `Female ≈ 0.2261`) cuts **Gender Equalized Odds Difference (EOD) by `95.4%`** (`0.0961 → 0.0044`) at just **`-0.92 pp` accuracy cost**, and narrows the **White–Black True Positive Rate (Recall) gap by `74.5%`** (`14.76 pp → 3.77 pp`).
- **Zero-CDN Offline Web Studio (`FairScore AI`):** Bundled Tailwind CSS, Chart.js, Lucide Icons, and local `.woff2` fonts (`Plus Jakarta Sans` & `JetBrains Mono`) run **100% offline** at `http://localhost:8000` with **~25–40 ms** live counterfactual + C++ TreeSHAP inference, a **16-step interactive spotlight Guided Tour**, and an instant **Bilingual (`EN | TR`)** UI switcher.

---

## Repository Structure

```text
.
├── server.py                               # FastAPI inference server (XGBoost + Fairlearn EO + C++ TreeSHAP)
├── frontend/
│   ├── index.html                          # Executive dark-glass SPA shell (4 views + spotlight tour + lightbox)
│   ├── app.js                              # Live counterfactual studio, EN/TR i18n, 16-step tour, Chart.js plugins
│   └── vendor/                             # Bundled offline assets (Tailwind, Chart.js, Lucide, .woff2 fonts)
├── src/
│   ├── 01_eda_and_preprocessing.py         # OpenML/UCI fetch, cleaning, 80/20 stratified split, fig1–fig3
│   ├── 02_modeling_and_xai.py              # ColumnTransformer, LR/RF/XGBoost benchmark, ROC & TreeSHAP, fig4–fig5
│   ├── 03_fairness_audit_and_mitigation.py # Fairlearn MetricFrame audit & ThresholdOptimizer (EO & DP), fig6–fig7
│   └── 04_publication_visuals.py           # Figure integrity audit & executive summary visuals, fig8–fig9
├── requirements.txt                        # Python package dependencies
├── .gitignore
└── README.md
```

---

## Setup & Installation

### Prerequisites
- **Python 3.10+** (tested through Python 3.14)
- Internet access is needed **only once** on initial pipeline execution to download the UCI Adult dataset via OpenML/UCI; once `data/` and `outputs/` are generated, the entire studio runs **100% offline**.

### 1. Clone the Repository
```bash
git clone https://github.com/tunahanekelik/fee445-income-prediction-fairness.git
cd fee445-income-prediction-fairness
```

### 2. Create & Activate a Virtual Environment (Recommended)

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

## Quick Start: Launching FairScore AI Studio

```bash
python server.py
```

- **Self-Healing Startup:** On a fresh clone where `data/` and `outputs/` do not yet exist, `server.py` (`ensure_artifacts()`) automatically runs `src/01`–`04` once to build the cleaned dataset, trained `best_model.joblib`, CSV/Markdown tables, and 300 DPI figures. On subsequent launches, startup takes **~1.2 seconds**.
- **Auto-Launch:** Starts Uvicorn on **`http://localhost:8000`** and opens your default browser automatically.
- **CLI Options:**
  ```bash
  python server.py --no-browser          # Headless mode (do not open browser automatically)
  python server.py --port 8080           # Custom port
  ```

### Studio Workspaces & Presenter Keyboard Shortcuts
| View / Key | Workspace & Interactive Capabilities |
| :---: | :--- |
| **`1`** | **Overview & Live Fairness Simulator:** Animated KPI cards, 1-click scenarios (`A` Ceteris Paribus Bias Trap, `B` High-Capital Executive, `C` Early-Career Service Associate), debounced (`110 ms`) sliders/dropdowns, `Strict` vs. `Proxy-consistent` counterfactual mode, Male vs. Female comparison cards, and live local TreeSHAP risk drivers. |
| **`2`** | **Historical Bias Lab:** Interactive Chart.js breakdowns of census label disparities by `sex` (`2.75×`), `race`, `education`, and `occupation` + 300 DPI figure lightbox (`fig1`–`fig3`). |
| **`3`** | **Models & Explainable AI:** Classifier leaderboard (`XGBoost`, `Random Forest`, `Logistic Regression`), grouped metric chart, and Top-10 `Mean \|SHAP\|` bar chart color-coded by `protected`, `proxy`, and `economic` roles + lightbox (`fig4`, `fig5`, `fig8`). |
| **`4`** | **Fairness Audit & Trade-off:** Interactive `Sex` / `Race` toggle, DPD & EOD before/after chart, Accuracy-vs-EOD Pareto scatter, learned group-specific threshold policy cards (`Male ≈ 0.567` vs. `Female ≈ 0.226`), and subgroup TPR breakdown + lightbox (`fig6`, `fig7`, `fig9`). |
| **`F`** | Toggle compact-rail **Fullscreen Presentation Mode**. |
| **`L`** | Instant **Bilingual Switcher (`EN ↔ TR`)** across all views, charts, and the Guided Tour (`0 ms` API overhead; also available via the header `EN \| TR` pill). |
| **`? Guided Tour`** | Launch the **16-step interactive spotlight walkthrough** (`#tour-btn`; auto-opens once on first visit, supports `←` / `→` / `Enter` / `Esc`). |
| **`A` / `B` / `C`** | Load calibrated live demo scenarios from any view. |
| **`M` / `W`** | Switch active customer profile between `Male` (`M`) and `Female` (`W`). |
| **`←` / `→` / `Esc`** | Navigate previous/next 300 DPI figure (or Guided Tour step) or close modal dialogs. |

### REST API Endpoints (`server.py`)
| Method & Path | Description |
| :--- | :--- |
| `GET /` | Serves the FairScore AI studio (`frontend/index.html`). |
| `GET /api/health` | Health & model readiness probe (`{"status": "ok", "models_loaded": true}`). |
| `GET /api/overview` | Pre-cached KPIs, dataset stats, model leaderboard, Top-15 SHAP, fairness audit, subgroup tables, learned thresholds, and dropdown options. |
| `POST /api/simulate` | Vectorized scoring for the submitted customer profile + Male/Female counterfactual pair (`strict` or `proxy` mode) + top-8 exact C++ TreeSHAP drivers (`pred_contribs=True`). |
| `GET /figures/<file>` | Serves 300 DPI publication PNG charts from `outputs/figures/`. |

---

## Running the Data Science Pipeline Directly

To execute or re-generate every analytical step, CSV/Markdown table, and 300 DPI figure manually:

```bash
python src/01_eda_and_preprocessing.py
python src/02_modeling_and_xai.py
python src/03_fairness_audit_and_mitigation.py
python src/04_publication_visuals.py
```

**One-Line Execution (Windows PowerShell):**
```powershell
python src/01_eda_and_preprocessing.py; python src/02_modeling_and_xai.py; python src/03_fairness_audit_and_mitigation.py; python src/04_publication_visuals.py
```

**One-Line Execution (macOS / Linux):**
```bash
python src/01_eda_and_preprocessing.py && python src/02_modeling_and_xai.py && python src/03_fairness_audit_and_mitigation.py && python src/04_publication_visuals.py
```

### Generated Local Artifacts (`data/` & `outputs/`)
- **`data/`:** `adult_raw.csv` (`48,842` rows), `adult_clean.csv` (`45,222` rows), `train.csv` (`36,177` rows), `test.csv` (`9,045` rows), `best_model.joblib` (serialized XGBoost `Pipeline`).
- **`outputs/figures/` (300 DPI `.png`):**
  - `fig1_income_distribution.png` · `fig2_income_by_demographics.png` · `fig3_education_occupation_impact.png`
  - `fig4_roc_curves.png` · `fig5_shap_summary.png` · `fig6_subgroup_disparity.png`
  - `fig7_fairness_mitigation_tradeoff.png` · `fig8_model_comparison_dashboard.png` · `fig9_executive_fairness_summary.png`
- **`outputs/tables/` (`.csv` & `.md`):**
  - `dataset_summary` · `model_performance` · `shap_feature_importance` · `fairness_comparison`
  - `subgroup_metrics_sex` · `subgroup_metrics_sex_after_eo` · `subgroup_metrics_race` · `subgroup_metrics_race_after_eo`

---

## Summary of Empirical Results

### 1. Predictive Modeling Benchmark (Held-Out Test Set, `n = 9,045`)
| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **XGBoost** | **0.8661** | 0.7645 | **0.6646** | **0.7110** | **0.9270** |
| **Random Forest** | 0.8552 | **0.7804** | 0.5785 | 0.6644 | 0.9129 |
| **Logistic Regression** | 0.8452 | 0.7306 | 0.5950 | 0.6559 | 0.9046 |

### 2. Algorithmic Fairness Audit & Mitigation (`ThresholdOptimizer` on XGBoost)
| Sensitive Attribute | Model Stage | Accuracy | F1-Score | DPD | EOD | Accuracy Delta |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Sex** | Baseline (Unmitigated) | 0.8661 | 0.7110 | 0.1800 | 0.0961 | 0.0000 |
| **Sex** | **Mitigated (Equalized Odds)** | **0.8569** | **0.6824** | **0.1052** | **0.0044** | **-0.0092** |
| **Sex** | Mitigated (Demographic Parity) | 0.8454 | 0.6391 | 0.0195 | 0.3503 | -0.0207 |
| **Race** | Baseline (Unmitigated) | 0.8661 | 0.7110 | 0.2118 | 0.4306 | 0.0000 |
| **Race** | Mitigated (Equalized Odds) | 0.8615 | 0.7100 | 0.1916 | 0.5128 | -0.0046 |
| **Race** | **Mitigated (Demographic Parity)** | **0.8636** | **0.7056** | **0.1278** | **0.2309** | **-0.0025** |

---

## Author
**Tunahan Ferramuz Ekelik** — FEE445: Data Science and Business Analytics (December 2026)
