/* =============================================================================
   FairScore AI — Algorithmic Fairness & Income Intelligence Studio
   Frontend controller (vanilla JS + Chart.js + Lucide, Bilingual EN/TR, Offline)
   ============================================================================= */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Palette & constants
  // ---------------------------------------------------------------------------
  const C = {
    indigo: "#6366F1", indigoSoft: "#818CF8", cyan: "#06B6D4", cyanSoft: "#67E8F9",
    emerald: "#34D399", amber: "#FBBF24", rose: "#FB7185", violet: "#A78BFA",
    slate: "#64748B", text: "#E2E8F0", muted: "#94A3B8",
  };
  const KIND_COLOR = { protected: C.rose, proxy: C.amber, economic: C.indigoSoft };
  const STAGES = ["Baseline (Unmitigated)", "Mitigated (Equalized Odds)", "Mitigated (Demographic Parity)"];
  const STAGE_COLOR = { "Baseline (Unmitigated)": C.slate, "Mitigated (Equalized Odds)": C.cyan, "Mitigated (Demographic Parity)": C.violet };
  const LANG_STORAGE_KEY = "fairscore_lang";
  const TOUR_STORAGE_KEY = "fairscore_tour_seen";

  // ---------------------------------------------------------------------------
  // Full Bilingual Dictionary (EN / TR)
  // ---------------------------------------------------------------------------
  const I18N = {
    en: {
      // Chrome & Rail
      "rail.subtitle": "Fairness & Income Intelligence",
      "rail.workspace": "Workspace",
      "nav.overview": "Overview & Simulator",
      "nav.eda": "Historical Bias Lab",
      "nav.models": "Models & Explainability",
      "nav.fairness": "Fairness Audit",
      "sys.title": "System",
      "sys.online": "Online",
      "sys.baseline": "baseline",
      "sys.fitted": "fitted",
      "sys.inference": "Inference",
      "sys.network": "Network",
      "sys.offline": "offline-ready",
      "rail.course": "FEE445 · Data Science & Business Analytics",
      "rail.author": "Tunahan Ferramuz Ekelik · Dec 2026",
      "top.eoActive": "Equalized Odds Active",
      "top.langTip": "Switch Language (L)",
      "top.tourTip": "Start Interactive Guided Tour",
      "top.tourBtn": "? Guided Tour",
      "top.shortcutsTip": "Keyboard shortcuts",
      "present.enter": "Presentation Mode",
      "present.exit": "Exit Presentation",
      "boot.connecting": "Connecting to inference engine…",
      "boot.unreachable": "Inference engine unreachable — is `python server.py` running?",

      // View Titles
      "viewTitle.overview": "Executive Overview & Live Fairness Simulator",
      "viewTitle.eda": "Exploratory Data & Historical Bias Lab",
      "viewTitle.models": "Predictive Models & Explainable AI (SHAP)",
      "viewTitle.fairness": "Algorithmic Fairness Audit & Mitigation Trade-off",

      // Shortcuts Modal
      "shortcuts.title": "Presenter Shortcuts",
      "sc.views": "Switch views",
      "sc.present": "Toggle presentation mode",
      "sc.scenarios": "Load demo scenario",
      "sc.sex": "Set sex to Male / Female",
      "sc.lang": "Toggle EN / TR language",
      "sc.esc": "Close lightbox / dialogs",
      "sc.arrows": "Previous / next figure in lightbox",

      // View 1 — Overview & Simulator
      "v1.badge": "Live Model Governance",
      "v1.heroTitle": 'Accurate income intelligence — <span class="gradient-text">without inherited bias.</span>',
      "v1.heroSub": "XGBoost income scoring audited with TreeSHAP and post-processed by Fairlearn Equalized Odds. Every control below re-scores the customer and their opposite-sex counterpart in real time.",
      "v1.scenariosLabel": "1-Click Scenarios",
      "v1.profileUpper": "Customer Profile",
      "v1.controlPanel": "Control Panel",
      "v1.live": "Live",
      "v1.cfUpper": "Counterfactual Comparison",
      "v1.cfTitle": "Baseline vs. Fair Model · Male vs. Female",
      "v1.ceteris": "Ceteris Paribus",
      "v1.shapUpper": "Risk Drivers · TreeSHAP",
      "v1.shapTitle": "Why the model decided",
      "legend.protected": "Protected",
      "legend.proxy": "Proxy",
      "legend.economic": "Economic",

      // KPI Cards
      "kpi.rocLabel": "ROC-AUC",
      "kpi.rocSub": "vs. Random Forest",
      "kpi.accLabel": "Baseline Accuracy",
      "kpi.recall": "Recall",
      "kpi.precision": "Precision",
      "kpi.eodLabel": "Gender EOD",
      "kpi.eodChip": "Fairness Verified",
      "kpi.eodSub": "Equalized Odds Diff.",
      "kpi.costLabel": "Accuracy Trade-off",
      "kpi.costChip": "< 1 pp cost",
      "kpi.costSub": "after mitigation",
      "kpi.before": "Before",
      "kpi.after": "After",

      // Scenarios
      "scA.name": "Ceteris Paribus Bias Trap",
      "scA.tag": "Identical résumé — baseline flips the decision on sex alone",
      "scB.name": "High-Capital Executive",
      "scB.tag": "Strong signals — both models agree on >$50K",
      "scC.name": "Early-Career Service Associate",
      "scC.tag": "Low-signal profile — both models agree on ≤$50K",

      // Controls
      "ctrl.sex": "Sex",
      "ctrl.male": "Male",
      "ctrl.female": "Female",
      "ctrl.age": "Age",
      "ctrl.ageUnit": "yrs",
      "ctrl.hours": "Hours / Week",
      "ctrl.hoursUnit": "h",
      "ctrl.capGain": "Capital Gain",
      "ctrl.capLoss": "Capital Loss",
      "ctrl.education": "Education",
      "ctrl.occupation": "Occupation",
      "ctrl.marital": "Marital Status",
      "ctrl.relationship": "Relationship",
      "ctrl.workclass": "Workclass",
      "ctrl.race": "Race",
      "ctrl.tagProtected": "protected",
      "ctrl.tagProxy": "proxy",
      "ctrl.advanced": "Advanced",
      "ctrl.cfMode": "Counterfactual Mode",
      "ctrl.whatChanges": "what changes?",
      "ctrl.whatChangesTip": "Strict: only sex changes. Proxy-consistent: Husband ↔ Wife also swaps, as it would in real data.",
      "ctrl.strict": "Strict",
      "ctrl.proxy": "Proxy-consistent",
      "ctrl.helpStrict": "Only the Sex attribute is flipped — every other field, including Relationship, is held identical.",
      "ctrl.helpProxy": "Sex is flipped and gendered proxies follow (Husband ↔ Wife), mirroring how the proxy co-varies in real data.",

      // Counterfactual Cards, Verdict & Chart
      "cf.maleTitle": "Male counterpart",
      "cf.femaleTitle": "Female counterpart",
      "cf.relPrefix": "Relationship",
      "cf.submitted": "Submitted profile",
      "cf.counterfactual": "Counterfactual",
      "cf.baseModel": "Baseline XGBoost",
      "cf.fairModel": "Fair Model · Equalized Odds",
      "cf.baseProbSub": "P(income > $50K)",
      "cf.fairProbSub": "P(approve) under fair policy",
      "cf.chartBase": "Baseline XGBoost",
      "cf.chartFair": "Fair Model (Equalized Odds)",
      "cf.thresholdLine": "DECISION THRESHOLD 50%",
      "verdict.biasDetected": "Bias Detected",
      "verdict.decisionFlipped": "Decision Flipped",
      "verdict.parityRestored": "Parity Restored",
      "verdict.fairnessVerified": "Fairness Verified",
      "verdict.thresholdEffect": "Group-Threshold Effect",
      "verdict.PR.title": "Bias Gap Eliminated",
      "verdict.PR.detail": "Baseline decision flips on sex alone; Equalized Odds restores an identical decision.",
      "verdict.TE1.title": "Group-Threshold Effect",
      "verdict.TE1.detail": "Equalized Odds equalises error rates at group level; individual borderline cases can still differ.",
      "verdict.TE2.title": "Group-Threshold Effect",
      "verdict.TE2.detail": "Group-specific thresholds change this borderline decision — a known cost of post-processing.",
      "verdict.CO.title": "Fairness Verified",
      "verdict.CO.detail": "Both models return the same decision for Male and Female counterparts.",
      "verdict.baseGap": "Baseline gap",
      "verdict.baseCol": "Baseline",
      "verdict.fairCol": "Fair model",
      "verdict.unequal": "Unequal",
      "verdict.equal": "Equal",
      "shap.pushLow": "← pushes toward ≤ $50K",
      "shap.pushHigh": "pushes toward > $50K →",

      // Feature labels (TreeSHAP drivers)
      "feat.age": "Age",
      "feat.education-num": "Education (Years)",
      "feat.capital-gain": "Capital Gain",
      "feat.capital-loss": "Capital Loss",
      "feat.hours-per-week": "Hours / Week",
      "feat.workclass": "Workclass",
      "feat.education": "Education",
      "feat.marital-status": "Marital Status",
      "feat.occupation": "Occupation",
      "feat.relationship": "Relationship",
      "feat.race": "Race",
      "feat.sex": "Sex",
      "feat.native-country": "Native Country",

      // View 2 — EDA
      "v2.badge": "Historical Bias Detected in Labels",
      "v2.title": "Historical Bias Lab",
      "v2.sub": "Before any model is trained, the 1994 census labels already encode a steep demographic gap. A purely accuracy-driven model will learn it as signal.",
      "v2.sexUpper": "Gender Disparity",
      "v2.sexTitle": "Observed >$50K Rate by Sex",
      "v2.sexRatioSub": "Male / Female ratio",
      "v2.raceUpper": "Racial Disparity",
      "v2.raceTitle": 'Observed &gt;$50K Rate by Race <span class="text-slate-500 font-medium">(dashed = population avg)</span>',
      "v2.raceGapBadge": "Up to 2.3× gap",
      "v2.eduUpper": "Education Gradient",
      "v2.eduTitle": ">$50K Rate by Education Level",
      "v2.occUpper": "Occupational Spread",
      "v2.occTitle": ">$50K Rate by Occupation",
      "eda.raw": "Raw Records",
      "eda.clean": "Cleaned Records",
      "eda.dropped": "dropped",
      "eda.split": "Train / Test",
      "eda.splitSub": "80 / 20 stratified",
      "eda.rate": "> $50K Rate",
      "eda.rateSub": "overall base rate",
      "eda.imb": "Class Imbalance",
      "eda.avg": "AVG",
      "eda.earnHigh": "earn > $50K",

      // View 3 — Models & XAI
      "v3.badge": "Benchmark · Test Set n = 9,045",
      "v3.title": "Predictive Models & Explainable AI",
      "v3.sub": "Three model families in a leak-free ColumnTransformer pipeline. TreeSHAP then opens the winning model to reveal direct and proxy gender signals.",
      "v3.lbUpper": "Model Leaderboard",
      "v3.lbTitle": "Held-out performance",
      "v3.lbBadge": "XGBoost wins 4 / 5",
      "v3.shapUpper": "Global Explainability",
      "v3.shapTitle": "Top 10 Mean |SHAP| · XGBoost",
      "v3.shapBadge": "3 gender signals",
      "v3.legProtected": "Direct protected attribute",
      "v3.legProxy": "Gender-correlated proxy",
      "v3.legEcon": "Socioeconomic",
      "v3.colModel": "Model",
      "v3.deployed": "Deployed",
      "m.Accuracy": "Accuracy",
      "m.Precision": "Precision",
      "m.Recall": "Recall",
      "m.F1-Score": "F1-Score",
      "m.ROC-AUC": "ROC-AUC",
      "xai.c1.title": "#1 driver is a gender proxy",
      "xai.c1.body": "Marital Status: Married-civ-spouse outranks age, capital gain and education — in 1994 census data it co-varies strongly with male household heads.",
      "xai.c2.title": "Sex: Female ranks #",
      "xai.c2.body": "The protected attribute itself systematically lowers predicted log-odds for women, all else equal.",
      "xai.c3.title": "Fairness-through-unawareness fails",
      "xai.c3.body": "Relationship: Husband / Wife encode gender explicitly — dropping the Sex column alone would not remove the bias.",

      // View 4 — Fairness Audit
      "v4.title": "Algorithmic Fairness Audit & Mitigation",
      "v4.sub": "Group-level disparities before and after post-processing, and the accuracy we pay for them.",
      "attr.Sex": "Sex",
      "attr.Race": "Race",
      "v4.groups": "groups",
      "v4.dispUpper": "Disparity Metrics",
      "v4.dispTitle": 'DPD & EOD — Before vs. After Mitigation <span class="text-slate-500 font-medium">(lower = fairer)</span>',
      "v4.paretoUpper": "Pareto View",
      "v4.paretoTitle": "Accuracy vs. Equalized Odds Difference",
      "v4.tprUpper": "Subgroup Recall",
      "v4.tprTitle": "True Positive Rate — Baseline vs. Equalized Odds",
      "v4.policyUpper": "Learned Decision Policy",
      "v4.policyTitle": "Group-specific thresholds (Sex)",
      "v4.fullUpper": "Full Comparison",
      "v4.dpdLabel": "Demographic Parity Difference",
      "v4.eodLabel": "Equalized Odds Difference",
      "v4.paretoX": "Equalized Odds Difference  (← fairer)",
      "v4.paretoY": "Accuracy",
      "v4.baseTpr": "Baseline TPR",
      "v4.eoTpr": "Equalized Odds TPR",
      "v4.colSelRate": "Selection rate",
      "v4.smallN": "small n",
      "v4.smallNTip": "Small test cohort — high threshold variance",
      "v4.fk.eodEo": "Equalized Odds Diff. (EO)",
      "v4.fk.dpdEo": "Demographic Parity Diff. (EO)",
      "v4.fk.accEo": "Accuracy (EO)",
      "v4.fk.wbEo": "White–Black TPR Gap (EO)",
      "v4.fk.dpdDp": "Demographic Parity Diff. (DP)",
      "v4.fk.eodDp": "Equalized Odds Diff. (DP)",
      "v4.fk.accShort": "acc.",
      "v4.impTitle": "Fairness impossibility, observed",
      "v4.impBody": 'Forcing <b class="text-slate-200">Demographic Parity</b> drives DPD to <span class="mono text-violet-300">{dpd}</span> but pushes EOD up to <span class="mono text-rose-300">{eod}</span>. When base rates differ (31.25% vs 11.36%), equal selection rates and equal error rates cannot both hold. This is the Chouldechova / Kleinberg trade-off.',
      "v4.varTitle": "Small-sample cohort variance",
      "v4.varBody": 'Under Equalized Odds the worst-case 5-group EOD rises <span class="mono text-rose-300">{bEod} → {eoEod}</span>. That rise comes from thresholds overfitting the tiny cohorts <b class="text-slate-200">Other (n=80)</b> and <b class="text-slate-200">Amer-Indian-Eskimo (n=90)</b>. Production audits should report bootstrapped confidence intervals for those groups.',
      "v4.thUnavailable": "Threshold details unavailable.",
      "v4.thThresholds": "thresholds",
      "v4.thRandom": "randomised",
      "v4.thExplain": "To equalize TPR and FPR across sex, the optimizer accepts women at a much lower score than men (vs. the default 0.50). This shows how strongly the baseline under-scores qualified women.",
      "v4.colAttr": "Attribute",
      "v4.colStage": "Stage",
      "v4.colDeltaAcc": "Δ Accuracy",
      "stage.Baseline (Unmitigated)": "Baseline (Unmitigated)",
      "stage.Mitigated (Equalized Odds)": "Mitigated (Equalized Odds)",
      "stage.Mitigated (Demographic Parity)": "Mitigated (Demographic Parity)",
      "stageShort.Baseline (Unmitigated)": "Baseline",
      "stageShort.Mitigated (Equalized Odds)": "Equalized Odds",
      "stageShort.Mitigated (Demographic Parity)": "Demographic Parity",

      // Galleries & Lightbox
      "pub.figures": "Publication Figures · 300 DPI",
      "fig.fig1": "Target Distribution",
      "fig.fig2": "Income by Sex & Race",
      "fig.fig3": "Education & Occupation Impact",
      "fig.fig4": "ROC Curve Comparison",
      "fig.fig5": "SHAP Beeswarm Summary",
      "fig.fig6": "Baseline Subgroup Disparity",
      "fig.fig7": "Mitigation Trade-off",
      "fig.fig8": "Model & Proxy Risk Dashboard",
      "fig.fig9": "Executive Fairness Summary",

      // Guided Tour & Toast
      "tour.stepOf": "Step {i} / {n}",
      "tour.whatItDoes": "What It Does",
      "tour.prev": "← Previous",
      "tour.skip": "Skip / Finish",
      "tour.next": "Next →",
      "tour.finish": "Finish Tour ✓",
      "tour.closeTip": "Close Tour (Esc)",
      "tour.goStep": "Go to Step",
      "tour.vb.overview": "View 1 · Simulator",
      "tour.vb.eda": "View 2 · Bias Lab",
      "tour.vb.models": "View 3 · Models & XAI",
      "tour.vb.fairness": "View 4 · Fairness Audit",
      "toast.title": "Guided Tour Ready",
      "toast.sub": "Walk through all 16 live panels & controls.",
      "toast.start": "Start",
      "toast.dismiss": "Dismiss",
    },

    tr: {
      // Chrome & Rail
      "rail.subtitle": "Adalet & Gelir Analitiği",
      "rail.workspace": "Çalışma Alanı",
      "nav.overview": "Genel Bakış & Simülatör",
      "nav.eda": "Tarihsel Önyargı Laboratuvarı",
      "nav.models": "Modeller & Açıklanabilirlik",
      "nav.fairness": "Algoritmik Adalet Denetimi",
      "sys.title": "Sistem",
      "sys.online": "Çevrimiçi",
      "sys.baseline": "referans",
      "sys.fitted": "kalibre",
      "sys.inference": "Çıkarım",
      "sys.network": "Ağ",
      "sys.offline": "çevrimdışı",
      "rail.course": "FEE445 · Veri Bilimi & İş Analitiği",
      "rail.author": "Tunahan Ferramuz Ekelik · Ara 2026",
      "top.eoActive": "Equalized Odds Aktif",
      "top.langTip": "Dili Değiştir (L)",
      "top.tourTip": "İnteraktif Rehber Turunu Başlat",
      "top.tourBtn": "? Rehber Turu",
      "top.shortcutsTip": "Klavye kısayolları",
      "present.enter": "Sunum Modu",
      "present.exit": "Sunumdan Çık",
      "boot.connecting": "Çıkarım motoruna bağlanılıyor…",
      "boot.unreachable": "Sunucuya ulaşılamadı — `python server.py` çalışıyor mu?",

      // View Titles
      "viewTitle.overview": "Yönetici Özeti & Canlı Adalet Simülatörü",
      "viewTitle.eda": "Keşifsel Veri & Tarihsel Önyargı Laboratuvarı",
      "viewTitle.models": "Tahminleyici Modeller & Açıklanabilir Yapay Zekâ (SHAP)",
      "viewTitle.fairness": "Algoritmik Adalet Denetimi & Ödünleşim Analizi",

      // Shortcuts Modal
      "shortcuts.title": "Sunum Kısayolları",
      "sc.views": "Sekmeler arasında geçiş yap",
      "sc.present": "Tam ekran sunum modunu aç/kapat",
      "sc.scenarios": "Demo senaryosu yükle",
      "sc.sex": "Cinsiyeti Erkek / Kadın yap",
      "sc.lang": "EN / TR dilini değiştir",
      "sc.esc": "Görsel / kısayol pencerelerini kapat",
      "sc.arrows": "Lightbox içinde önceki / sonraki şekil",

      // View 1 — Overview & Simulator
      "v1.badge": "Canlı Model Yönetişimi",
      "v1.heroTitle": 'Yüksek doğruluklu gelir tahmini — <span class="gradient-text">miras alınan önyargı olmadan.</span>',
      "v1.heroSub": "TreeSHAP ile denetlenen ve Fairlearn Equalized Odds ile kalibre edilen XGBoost gelir skorlama motoru. Aşağıdaki her kontrol, müşteriyi ve karşı cinsiyet karşılığını gerçek zamanlı olarak yeniden skorlar.",
      "v1.scenariosLabel": "Tek Tık Senaryolar",
      "v1.profileUpper": "Müşteri Profili",
      "v1.controlPanel": "Kontrol Paneli",
      "v1.live": "Canlı",
      "v1.cfUpper": "Karşıolgusal Karşılaştırma",
      "v1.cfTitle": "Referans vs. Adil Model · Erkek vs. Kadın",
      "v1.ceteris": "Ceteris Paribus",
      "v1.shapUpper": "Risk Sürücüleri · TreeSHAP",
      "v1.shapTitle": "Model neden bu kararı verdi?",
      "legend.protected": "Korunan",
      "legend.proxy": "Vekil",
      "legend.economic": "Ekonomik",

      // KPI Cards
      "kpi.rocLabel": "ROC-AUC",
      "kpi.rocSub": "Random Forest'a kıyasla",
      "kpi.accLabel": "Referans Doğruluk",
      "kpi.recall": "Duyarlılık",
      "kpi.precision": "Kesinlik",
      "kpi.eodLabel": "Cinsiyet EOD",
      "kpi.eodChip": "Adalet Doğrulandı",
      "kpi.eodSub": "Equalized Odds Farkı",
      "kpi.costLabel": "Doğruluk Ödünleşimi",
      "kpi.costChip": "< 1 puan maliyet",
      "kpi.costSub": "mitigasyon sonrası",
      "kpi.before": "Önce",
      "kpi.after": "Sonra",

      // Scenarios
      "scA.name": "Ceteris Paribus Önyargı Tuzağı",
      "scA.tag": "Birebir aynı özgeçmiş — referans model kararı yalnızca cinsiyetle tersine çeviriyor",
      "scB.name": "Yüksek Sermayeli Yönetici",
      "scB.tag": "Güçlü ekonomik sinyaller — her iki model de >$50K onayında hemfikir",
      "scC.name": "Kariyer Başı Hizmet Çalışanı",
      "scC.tag": "Düşük gelir sinyali — her iki model de ≤$50K kararında hemfikir",

      // Controls
      "ctrl.sex": "Cinsiyet",
      "ctrl.male": "Erkek",
      "ctrl.female": "Kadın",
      "ctrl.age": "Yaş",
      "ctrl.ageUnit": "yaş",
      "ctrl.hours": "Haftalık Çalışma",
      "ctrl.hoursUnit": "sa",
      "ctrl.capGain": "Sermaye Kazancı",
      "ctrl.capLoss": "Sermaye Kaybı",
      "ctrl.education": "Eğitim",
      "ctrl.occupation": "Meslek",
      "ctrl.marital": "Medeni Durum",
      "ctrl.relationship": "Hane İlişkisi",
      "ctrl.workclass": "Çalışma Sınıfı",
      "ctrl.race": "Irk",
      "ctrl.tagProtected": "korunan",
      "ctrl.tagProxy": "vekil",
      "ctrl.advanced": "Gelişmiş",
      "ctrl.cfMode": "Karşıolgusal Mod",
      "ctrl.whatChanges": "ne değişir?",
      "ctrl.whatChangesTip": "Saf (Strict): yalnızca cinsiyet değişir. Vekil-Uyumlu: gerçek verideki gibi Husband ↔ Wife rolü de birlikte değişir.",
      "ctrl.strict": "Saf (Strict)",
      "ctrl.proxy": "Vekil-Uyumlu",
      "ctrl.helpStrict": "Yalnızca Cinsiyet değiştirilir — Hane İlişkisi dahil diğer 12 özelliğin tamamı birebir sabit tutulur.",
      "ctrl.helpProxy": "Cinsiyet değişirken cinsiyet kodlu vekil değişkenler de (Husband ↔ Wife) gerçek verideki gibi birlikte döner.",

      // Counterfactual Cards, Verdict & Chart
      "cf.maleTitle": "Erkek Karşılığı",
      "cf.femaleTitle": "Kadın Karşılığı",
      "cf.relPrefix": "Hane İlişkisi",
      "cf.submitted": "Seçili Profil",
      "cf.counterfactual": "Karşıolgusal",
      "cf.baseModel": "Referans XGBoost",
      "cf.fairModel": "Adil Model · Equalized Odds",
      "cf.baseProbSub": "P(gelir > $50K)",
      "cf.fairProbSub": "Adil politika onay skoru",
      "cf.chartBase": "Referans XGBoost",
      "cf.chartFair": "Adil Model (Equalized Odds)",
      "cf.thresholdLine": "KARAR EŞİĞİ %50",
      "verdict.biasDetected": "Önyargı Tespit Edildi",
      "verdict.decisionFlipped": "Karar Tersine Döndü",
      "verdict.parityRestored": "Eşitlik Sağlandı",
      "verdict.fairnessVerified": "Adalet Doğrulandı",
      "verdict.thresholdEffect": "Grup Eşiği Etkisi",
      "verdict.PR.title": "Önyargı Farkı Giderildi",
      "verdict.PR.detail": "Referans model kararı yalnızca cinsiyet yüzünden tersine çeviriyor; Equalized Odds her iki adaya da eşit karar veriyor.",
      "verdict.TE1.title": "Grup Eşiği Etkisi",
      "verdict.TE1.detail": "Equalized Odds hata oranlarını grup düzeyinde eşitler; sınırda kalan tekil profillerde grup eşiği farkı görülebilir.",
      "verdict.TE2.title": "Grup Eşiği Etkisi",
      "verdict.TE2.detail": "Grup bazlı karar eşikleri bu sınır profilin kararını değiştiriyor — son-işleme (post-processing) yönteminin bilinen etkisi.",
      "verdict.CO.title": "Adalet Doğrulandı",
      "verdict.CO.detail": "Her iki model de Erkek ve Kadın karşılıkları için aynı tutarlı kararı üretiyor.",
      "verdict.baseGap": "Referans farkı",
      "verdict.baseCol": "Referans",
      "verdict.fairCol": "Adil model",
      "verdict.unequal": "Eşitsiz",
      "verdict.equal": "Eşit",
      "shap.pushLow": "← ≤ $50K yönüne iter",
      "shap.pushHigh": "> $50K yönüne iter →",

      // Feature labels (TreeSHAP drivers)
      "feat.age": "Yaş",
      "feat.education-num": "Eğitim (Yıl)",
      "feat.capital-gain": "Sermaye Kazancı",
      "feat.capital-loss": "Sermaye Kaybı",
      "feat.hours-per-week": "Haftalık Saat",
      "feat.workclass": "Çalışma Sınıfı",
      "feat.education": "Eğitim",
      "feat.marital-status": "Medeni Durum",
      "feat.occupation": "Meslek",
      "feat.relationship": "Hane İlişkisi",
      "feat.race": "Irk",
      "feat.sex": "Cinsiyet",
      "feat.native-country": "Ülke",

      // View 2 — EDA
      "v2.badge": "Etiketlerde Tarihsel Önyargı Tespit Edildi",
      "v2.title": "Tarihsel Önyargı Laboratuvarı",
      "v2.sub": "Henüz hiçbir model eğitilmeden önce 1994 nüfus sayımı etiketleri keskin bir demografik uçurum barındırır. Yalnızca doğruluk odaklı her model bu farkı sinyal olarak öğrenir.",
      "v2.sexUpper": "Cinsiyet Eşitsizliği",
      "v2.sexTitle": "Cinsiyete Göre Gözlenen >$50K Oranı",
      "v2.sexRatioSub": "Erkek / Kadın oranı",
      "v2.raceUpper": "Irksal Eşitsizlik",
      "v2.raceTitle": 'Irka Göre Gözlenen &gt;$50K Oranı <span class="text-slate-500 font-medium">(kesikli = genel ort.)</span>',
      "v2.raceGapBadge": "2.3×'e varan fark",
      "v2.eduUpper": "Eğitim Gradyanı",
      "v2.eduTitle": "Eğitim Seviyesine Göre >$50K Oranı",
      "v2.occUpper": "Mesleki Dağılım",
      "v2.occTitle": "Meslek Gruplarına Göre >$50K Oranı",
      "eda.raw": "Ham Kayıt",
      "eda.clean": "Temiz Kayıt",
      "eda.dropped": "çıkarıldı",
      "eda.split": "Eğitim / Test",
      "eda.splitSub": "80 / 20 katmanlı",
      "eda.rate": "> $50K Oranı",
      "eda.rateSub": "genel taban oran",
      "eda.imb": "Sınıf Dengesizliği",
      "eda.avg": "ORT",
      "eda.earnHigh": ">$50K kazanıyor",

      // View 3 — Models & XAI
      "v3.badge": "Benchmark · Test Seti n = 9,045",
      "v3.title": "Tahminleyici Modeller & Açıklanabilir Yapay Zekâ",
      "v3.sub": "Veri sızıntısız ColumnTransformer hattında üç model ailesi yarıştırıldı. Ardından TreeSHAP, şampiyon modelin içindeki doğrudan ve vekil cinsiyet sinyallerini açığa çıkarır.",
      "v3.lbUpper": "Model Liderlik Tablosu",
      "v3.lbTitle": "Test seti performansı",
      "v3.lbBadge": "XGBoost 4 / 5 metrikte lider",
      "v3.shapUpper": "Global Açıklanabilirlik",
      "v3.shapTitle": "İlk 10 Ortalama |SHAP| · XGBoost",
      "v3.shapBadge": "3 cinsiyet sinyali",
      "v3.legProtected": "Doğrudan korunan özellik",
      "v3.legProxy": "Cinsiyet ilişkili vekil değişken",
      "v3.legEcon": "Sosyoekonomik",
      "v3.colModel": "Model",
      "v3.deployed": "Canlıda",
      "m.Accuracy": "Doğruluk",
      "m.Precision": "Kesinlik",
      "m.Recall": "Duyarlılık",
      "m.F1-Score": "F1-Skoru",
      "m.ROC-AUC": "ROC-AUC",
      "xai.c1.title": "#1 sürücü bir cinsiyet vekili",
      "xai.c1.body": "Marital Status: Married-civ-spouse yaş, sermaye kazancı ve eğitimi geride bırakıyor — 1994 verisinde erkek hane reisleriyle yüksek korelasyon taşır.",
      "xai.c2.title": "Sex: Female #",
      "xai.c2.body": "Doğrudan korunan özelliğin kendisi, diğer tüm koşullar eşitken kadınların tahmin edilen log-odds skorunu sistematik biçimde düşürür.",
      "xai.c3.title": "Görmezden gelerek adalet çalışmaz",
      "xai.c3.body": "Relationship: Husband / Wife cinsiyeti açıkça kodlar — yalnızca Sex sütununu silmek önyargıyı ortadan kaldırmaz.",

      // View 4 — Fairness Audit
      "v4.title": "Algoritmik Adalet Denetimi & Mitigasyon",
      "v4.sub": "Son-işleme (post-processing) öncesi ve sonrasında grup düzeyinde eşitsizlikler ve ödediğimiz doğruluk maliyeti.",
      "attr.Sex": "Cinsiyet",
      "attr.Race": "Irk",
      "v4.groups": "grup",
      "v4.dispUpper": "Eşitsizlik Metrikleri",
      "v4.dispTitle": 'DPD & EOD — Mitigasyon Öncesi vs. Sonrası <span class="text-slate-500 font-medium">(düşük = daha adil)</span>',
      "v4.paretoUpper": "Pareto Görünümü",
      "v4.paretoTitle": "Doğruluk vs. Equalized Odds Farkı",
      "v4.tprUpper": "Alt Grup Duyarlılığı (Recall)",
      "v4.tprTitle": "True Positive Rate — Referans vs. Equalized Odds",
      "v4.policyUpper": "Öğrenilmiş Karar Politikası",
      "v4.policyTitle": "Gruba özel karar eşikleri (Cinsiyet)",
      "v4.fullUpper": "Tam Karşılaştırma",
      "v4.dpdLabel": "Demografik Parite Farkı (DPD)",
      "v4.eodLabel": "Equalized Odds Farkı (EOD)",
      "v4.paretoX": "Equalized Odds Farkı  (← daha adil)",
      "v4.paretoY": "Doğruluk",
      "v4.baseTpr": "Referans TPR",
      "v4.eoTpr": "Equalized Odds TPR",
      "v4.colSelRate": "Seçim oranı",
      "v4.smallN": "küçük n",
      "v4.smallNTip": "Küçük test alt grubu — yüksek eşik varyansı",
      "v4.fk.eodEo": "Equalized Odds Farkı (EO)",
      "v4.fk.dpdEo": "Demografik Parite Farkı (EO)",
      "v4.fk.accEo": "Doğruluk (EO)",
      "v4.fk.wbEo": "Beyaz–Siyah TPR Farkı (EO)",
      "v4.fk.dpdDp": "Demografik Parite Farkı (DP)",
      "v4.fk.eodDp": "Equalized Odds Farkı (DP)",
      "v4.fk.accShort": "doğ.",
      "v4.impTitle": "Adalet imkânsızlık teoremi (gözlenen)",
      "v4.impBody": '<b class="text-slate-200">Demographic Parity</b> zorlandığında DPD <span class="mono text-violet-300">{dpd}</span> değerine düşer ancak EOD <span class="mono text-rose-300">{eod}</span> seviyesine fırlar. Taban oranlar farklıyken (%31.25 vs %11.36) eşit seçim oranı ile eşit hata oranı matematiksel olarak aynı anda sağlanamaz (Chouldechova / Kleinberg ödünleşimi).',
      "v4.varTitle": "Küçük örneklem varyansı uyarısı",
      "v4.varBody": 'Equalized Odds altında 5 gruplu en kötü durum EOD değeri <span class="mono text-rose-300">{bEod} → {eoEod}</span> yükselir. Bunun nedeni eşiklerin çok küçük test alt gruplarında (<b class="text-slate-200">Other n=80</b> ve <b class="text-slate-200">Amer-Indian-Eskimo n=90</b>) aşırı uyum (overfitting) göstermesidir. Canlı denetimlerde bu gruplar için bootstrap güven aralıkları raporlanmalıdır.',
      "v4.thUnavailable": "Eşik detayları mevcut değil.",
      "v4.thThresholds": "eşikler",
      "v4.thRandom": "rastgeleleştirme",
      "v4.thExplain": "Cinsiyetler arası TPR ve FPR'yi eşitlemek için optimizasyon, kadınları erkeklerden çok daha düşük bir eşikte (varsayılan 0.50 yerine ≈0.226) kabul eder. Bu fark, referans modelin nitelikli kadınları ne kadar düşük puanladığını gösterir.",
      "v4.colAttr": "Özellik",
      "v4.colStage": "Aşama",
      "v4.colDeltaAcc": "Δ Doğruluk",
      "stage.Baseline (Unmitigated)": "Referans (Müdahalesiz)",
      "stage.Mitigated (Equalized Odds)": "Adil Model (Equalized Odds)",
      "stage.Mitigated (Demographic Parity)": "Adil Model (Demographic Parity)",
      "stageShort.Baseline (Unmitigated)": "Referans",
      "stageShort.Mitigated (Equalized Odds)": "Equalized Odds",
      "stageShort.Mitigated (Demographic Parity)": "Demographic Parity",

      // Galleries & Lightbox
      "pub.figures": "Yayın Grafikleri · 300 DPI",
      "fig.fig1": "Hedef Gelir Dağılımı",
      "fig.fig2": "Cinsiyet & Irka Göre Gelir",
      "fig.fig3": "Eğitim & Meslek Etkisi",
      "fig.fig4": "ROC Eğrisi Karşılaştırması",
      "fig.fig5": "SHAP Beeswarm Özeti",
      "fig.fig6": "Referans Alt Grup Eşitsizliği",
      "fig.fig7": "Mitigasyon Ödünleşim Analizi",
      "fig.fig8": "Model & Vekil Risk Paneli",
      "fig.fig9": "Yönetici Adalet Özeti",

      // Guided Tour & Toast
      "tour.stepOf": "Adım {i} / {n}",
      "tour.whatItDoes": "Ne İşe Yarar?",
      "tour.prev": "← Önceki",
      "tour.skip": "Geç / Bitir",
      "tour.next": "Sonraki →",
      "tour.finish": "Turu Tamamla ✓",
      "tour.closeTip": "Turu Kapat (Esc)",
      "tour.goStep": "Adıma git",
      "tour.vb.overview": "Görünüm 1 · Simülatör",
      "tour.vb.eda": "Görünüm 2 · Önyargı Lab",
      "tour.vb.models": "Görünüm 3 · Modeller & XAI",
      "tour.vb.fairness": "Görünüm 4 · Adalet Denetimi",
      "toast.title": "Rehber Turu Hazır",
      "toast.sub": "16 canlı panel ve kontrolü adım adım keşfet.",
      "toast.start": "Başlat",
      "toast.dismiss": "Kapat",
    },
  };

  // ---------------------------------------------------------------------------
  // State & Helpers
  // ---------------------------------------------------------------------------
  function readSavedLang() {
    try { return localStorage.getItem(LANG_STORAGE_KEY) === "tr" ? "tr" : "en"; }
    catch (_) { return "en"; }
  }

  const state = {
    lang: readSavedLang(),
    ov: null,
    profile: null,
    scenario: null,
    attr: "Sex",
    charts: {},
    initialized: new Set(),
    view: "overview",
    lb: { group: [], index: 0 },
    tour: { open: false, step: 0, rect: null, raf: null, trackRaf: null },
    abort: null,
    timer: null,
    lastResult: null,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const icons = () => window.lucide && window.lucide.createIcons();
  const fmtInt = (n) => Number(n).toLocaleString("en-US");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const t = (key, vars = null) => {
    let str = I18N[state.lang]?.[key] ?? I18N.en[key] ?? key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => { str = str.replaceAll(`{${k}}`, v); });
    }
    return str;
  };
  const figTitle = (f) => t(`fig.${f.id}`) !== `fig.${f.id}` ? t(`fig.${f.id}`) : f.title;

  async function api(path, opts = {}) {
    const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
    if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
    return res.json();
  }

  function tween(el, to, { decimals = 1, prefix = "", suffix = "", duration = 900, from } = {}) {
    if (!el) return;
    if (duration <= 0) {
      el.dataset.v = to;
      el.textContent = `${prefix}${Number(to).toFixed(decimals)}${suffix}`;
      return;
    }
    const start = from ?? parseFloat(el.dataset.v ?? "0");
    const t0 = performance.now();
    el.dataset.v = to;
    const ease = (p) => 1 - Math.pow(1 - p, 3);
    const step = (now) => {
      const p = clamp((now - t0) / duration, 0, 1);
      const v = start + (to - start) * ease(p);
      el.textContent = `${prefix}${v.toFixed(decimals)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------------------
  // Chart.js theme & plugins
  // ---------------------------------------------------------------------------
  function setupCharts() {
    Chart.defaults.color = C.muted;
    Chart.defaults.font.family = '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    Chart.defaults.font.size = 11.5;
    Chart.defaults.borderColor = "rgba(255,255,255,0.06)";
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.animation.duration = 750;
    Chart.defaults.animation.easing = "easeOutCubic";
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.pointStyle = "rectRounded";
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.legend.labels.boxHeight = 8;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Object.assign(Chart.defaults.plugins.tooltip, {
      backgroundColor: "rgba(9,13,22,0.96)", borderColor: "rgba(255,255,255,0.12)", borderWidth: 1,
      padding: 11, cornerRadius: 10, titleColor: "#fff", bodyColor: "#CBD5E1",
      titleFont: { weight: "700", size: 12 }, bodyFont: { family: '"JetBrains Mono", monospace', size: 11.5 },
      displayColors: true, boxPadding: 4,
    });

    Chart.register({
      id: "valueLabels",
      afterDatasetsDraw(chart, _args, opts) {
        if (!opts || !opts.enabled) return;
        const { ctx } = chart;
        const horizontal = chart.options.indexAxis === "y";
        ctx.save();
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = opts.color || "#CBD5E1";
        chart.data.datasets.forEach((ds, i) => {
          const meta = chart.getDatasetMeta(i);
          if (meta.hidden || ds.type === "line") return;
          meta.data.forEach((el, j) => {
            const v = ds.data[j];
            if (v == null || typeof v === "object") return;
            const txt = opts.formatter ? opts.formatter(v) : String(v);
            if (horizontal) { ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(txt, el.x + 6, el.y); }
            else { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(txt, el.x, el.y - 5); }
          });
        });
        ctx.restore();
      },
    });

    Chart.register({
      id: "refLine",
      afterDatasetsDraw(chart, _args, opts) {
        if (!opts || opts.value == null) return;
        const { ctx, chartArea: a, scales } = chart;
        const vertical = opts.axis === "x";
        const scale = vertical ? scales.x : scales.y;
        if (!scale) return;
        const p = scale.getPixelForValue(opts.value);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = opts.color || "rgba(255,255,255,.45)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (vertical) { ctx.moveTo(p, a.top); ctx.lineTo(p, a.bottom); } else { ctx.moveTo(a.left, p); ctx.lineTo(a.right, p); }
        ctx.stroke();
        ctx.setLineDash([]);
        if (opts.label) {
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = opts.color || "rgba(255,255,255,.7)";
          if (vertical) { ctx.textAlign = "left"; ctx.fillText(opts.label, p + 6, a.top + 11); }
          else { ctx.textAlign = "right"; ctx.fillText(opts.label, a.right - 2, p - 6); }
        }
        ctx.restore();
      },
    });

    Chart.register({
      id: "pointLabels",
      afterDatasetsDraw(chart, _args, opts) {
        if (!opts || !opts.enabled) return;
        const { ctx } = chart;
        ctx.save();
        chart.data.datasets.forEach((ds, i) => {
          const meta = chart.getDatasetMeta(i);
          meta.data.forEach((el, j) => {
            const d = ds.data[j];
            if (!d || !d.label) return;
            ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = "#E2E8F0";
            ctx.textAlign = d.align || "left";
            const dx = d.align === "right" ? -14 : 14;
            ctx.fillText(d.label, el.x + dx, el.y - 2);
            ctx.font = '600 10px "JetBrains Mono", monospace';
            ctx.fillStyle = "#94A3B8";
            ctx.fillText(d.sub || "", el.x + dx, el.y + 12);
          });
        });
        ctx.restore();
      },
    });
  }

  function gradient(c1, c2, horizontal = false) {
    return (ctx) => {
      const { chart } = ctx;
      const a = chart.chartArea;
      if (!a) return c1;
      const g = horizontal
        ? chart.ctx.createLinearGradient(a.left, 0, a.right, 0)
        : chart.ctx.createLinearGradient(0, a.bottom, 0, a.top);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      return g;
    };
  }

  function makeChart(id, config) {
    if (state.charts[id]) state.charts[id].destroy();
    const el = document.getElementById(id);
    state.charts[id] = new Chart(el, config);
    return state.charts[id];
  }

  // ---------------------------------------------------------------------------
  // Navigation, language switcher, presentation mode, shortcuts
  // ---------------------------------------------------------------------------
  const VIEW_KEYS = ["overview", "eda", "models", "fairness"];
  const VIEW_INIT = {};

  function setView(view, push = true) {
    if (!VIEW_KEYS.includes(view)) view = "overview";
    state.view = view;
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    $$("#nav .nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $("#view-title").textContent = t(`viewTitle.${view}`);
    if (push && location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
    if (!state.initialized.has(view) && VIEW_INIT[view]) {
      state.initialized.add(view);
      requestAnimationFrame(() => VIEW_INIT[view]());
    } else {
      requestAnimationFrame(() => Object.values(state.charts).forEach((c) => c.resize()));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function togglePresentation(force) {
    const on = force ?? !document.body.classList.contains("presenting");
    document.body.classList.toggle("presenting", on);
    $("#present-label").textContent = on ? t("present.exit") : t("present.enter");
    const btn = $("#present-btn");
    btn.querySelector("svg")?.remove();
    btn.insertAdjacentHTML("afterbegin", `<i data-lucide="${on ? "minimize-2" : "maximize-2"}" class="h-4 w-4" id="present-icon"></i>`);
    $$("#present-btn i").slice(1).forEach((n) => n.remove());
    icons();
    try {
      if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.();
      if (!on && document.fullscreenElement) document.exitFullscreen?.();
    } catch (_) { /* fullscreen may be blocked; presentation layout still applies */ }
    setTimeout(() => Object.values(state.charts).forEach((c) => c.resize()), 350);
  }

  function renderShortcutsList() {
    const rows = [
      ["1 – 4", t("sc.views")],
      ["F", t("sc.present")],
      ["A / B / C", t("sc.scenarios")],
      ["M / W", t("sc.sex")],
      ["L", t("sc.lang")],
      ["Esc", t("sc.esc")],
      ["← / →", t("sc.arrows")],
    ];
    $("#shortcut-list").innerHTML = rows.map(([k, d]) =>
      `<div class="flex items-center justify-between"><span>${d}</span><span class="mono rounded-md border hairline px-2 py-0.5 text-[11.5px] text-slate-200">${k}</span></div>`).join("");
  }

  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    $$("#lang-toggle [data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === state.lang));
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$("[data-i18n-title]").forEach((el) => { el.setAttribute("title", t(el.dataset.i18nTitle)); });
    $("#view-title").textContent = t(`viewTitle.${state.view}`);
    const presenting = document.body.classList.contains("presenting");
    $("#present-label").textContent = presenting ? t("present.exit") : t("present.enter");
    renderShortcutsList();
  }

  function setLanguage(lang, { initial = false } = {}) {
    if (!["en", "tr"].includes(lang)) return;
    state.lang = lang;
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch (_) { /* ignore */ }
    applyStaticI18n();

    if (initial || !state.ov) return;

    // Re-render View 1 dynamically without resetting user inputs or firing extra API requests
    renderKPIs({ instant: true });
    renderScenarios();
    renderControls();
    syncControls();
    buildCfCards();
    if (state.initialized.has("overview")) initCfChart();
    if (state.lastResult) renderSimulation(state.lastResult, { instant: true });

    // Re-render any initialized secondary views so Chart.js labels & tables update live
    if (state.initialized.has("eda")) VIEW_INIT.eda();
    if (state.initialized.has("models")) VIEW_INIT.models();
    if (state.initialized.has("fairness")) {
      renderFairness();
      renderThresholds();
      renderFairTable();
      renderGallery("fairness");
    }

    // Update open lightbox caption if visible
    if (!$("#lightbox").classList.contains("hidden-lb") && state.lb.group.length) {
      showLightboxFigure();
    }

    // Update open Guided Tour step card live without closing or resetting step
    if (state.tour.open) {
      renderTourCardContent(state.tour.step);
      requestAnimationFrame(syncSpotlightInstant);
    }
    icons();
  }

  function toggleLanguage() {
    setLanguage(state.lang === "en" ? "tr" : "en");
  }

  function bindChrome() {
    $$("#nav .nav-item").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    $$("#lang-toggle [data-lang]").forEach((b) => b.addEventListener("click", () => setLanguage(b.dataset.lang)));
    $("#present-btn").addEventListener("click", () => togglePresentation());
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && document.body.classList.contains("presenting")) togglePresentation(false);
    });
    renderShortcutsList();
    $("#shortcuts-btn").addEventListener("click", () => $("#shortcuts").classList.toggle("hidden-lb"));
    $("#shortcuts-close")?.addEventListener("click", () => $("#shortcuts").classList.add("hidden-lb"));
    $("#shortcuts").addEventListener("click", (e) => {
      if (e.target.id === "shortcuts" || e.target.closest("[data-close-shortcuts]")) $("#shortcuts").classList.add("hidden-lb");
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      const typing = ["input", "select", "textarea"].includes(tag) || e.metaKey || e.ctrlKey || e.altKey;

      if (state.tour.open) {
        if (e.key === "Escape") { e.preventDefault(); closeTour(true); }
        else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); nextTourStep(); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); prevTourStep(); }
        else if (!typing && e.key.toLowerCase() === "l") { e.preventDefault(); toggleLanguage(); }
        return;
      }

      const lbOpen = !$("#lightbox").classList.contains("hidden-lb");
      if (e.key === "Escape") { closeLightbox(); $("#shortcuts").classList.add("hidden-lb"); return; }
      if (lbOpen) {
        if (e.key === "ArrowRight") stepLightbox(1);
        if (e.key === "ArrowLeft") stepLightbox(-1);
        return;
      }
      if (typing) return;
      const k = e.key.toLowerCase();
      if (["1", "2", "3", "4"].includes(k)) setView(VIEW_KEYS[+k - 1]);
      else if (k === "f") togglePresentation();
      else if (k === "l") toggleLanguage();
      else if (["a", "b", "c"].includes(k)) { setView("overview"); loadScenario(k.toUpperCase()); }
      else if (k === "m" || k === "w") { setProfile({ sex: k === "m" ? "Male" : "Female" }); }
    });
    window.addEventListener("hashchange", () => setView(location.hash.slice(1), false));
  }

  // ---------------------------------------------------------------------------
  // VIEW 1 · KPIs
  // ---------------------------------------------------------------------------
  function renderKPIs({ instant = false } = {}) {
    const k = state.ov.kpis;
    const models = state.ov.models;
    const rf = models.find((m) => m.Model === "Random Forest");
    const xgbRow = models.find((m) => m.Model === k.best_model);
    const cards = [
      {
        label: t("kpi.rocLabel"), icon: "target", tone: "indigo", value: k.roc_auc, decimals: 4,
        chip: `${k.best_model}`, chipClass: "badge-info",
        sub: `+${(k.roc_auc - rf["ROC-AUC"]).toFixed(4)} ${t("kpi.rocSub")}`,
        meter: k.roc_auc,
      },
      {
        label: t("kpi.accLabel"), icon: "gauge", tone: "cyan", value: k.accuracy * 100, decimals: 2, suffix: "%",
        chip: `F1 ${k.f1.toFixed(4)}`, chipClass: "badge-cyan",
        sub: `${t("kpi.recall")} ${(xgbRow.Recall * 100).toFixed(2)}% · ${t("kpi.precision")} ${(xgbRow.Precision * 100).toFixed(2)}%`,
        meter: k.accuracy,
      },
      {
        label: t("kpi.eodLabel"), icon: "shield-check", tone: "emerald", value: k.eod_reduction_pct, decimals: 1, suffix: "%",
        chip: t("kpi.eodChip"), chipClass: "badge-ok",
        sub: `<span class="mono">${k.eod_before.toFixed(4)} → ${k.eod_after.toFixed(4)}</span> ${t("kpi.eodSub")}`,
        compare: [k.eod_before, k.eod_after],
      },
      {
        label: t("kpi.costLabel"), icon: "trending-down", tone: "amber", value: k.accuracy_cost_pp, decimals: 2, suffix: " pp",
        chip: t("kpi.costChip"), chipClass: "badge-flip",
        sub: `<span class="mono">${(k.accuracy * 100).toFixed(2)}% → ${(k.accuracy_after * 100).toFixed(2)}%</span> ${t("kpi.costSub")}`,
        compare: [k.accuracy, k.accuracy_after], compareIsAccuracy: true,
      },
    ];
    const toneHex = { indigo: C.indigo, cyan: C.cyan, emerald: "#10B981", amber: "#F59E0B" };
    $("#kpi-grid").innerHTML = cards.map((c, i) => {
      let visual = "";
      if (c.meter != null) {
        const w = instant ? `${c.meter * 100}%` : "0";
        visual = `<div class="bar-track mt-4 !h-[6px]"><div class="bar-fill" data-w="${c.meter * 100}" style="width:${w};background:linear-gradient(90deg, ${toneHex[c.tone]}, ${C.cyanSoft})"></div></div>`;
      } else {
        const [b, a] = c.compare;
        const max = c.compareIsAccuracy ? 1 : b;
        const wb = (b / max) * 100;
        const wa = Math.max((a / max) * 100, 1.2);
        visual = `
          <div class="mt-4 space-y-1.5">
            <div class="flex items-center gap-2 text-[10.5px] text-slate-500"><span class="w-12">${t("kpi.before")}</span><div class="bar-track flex-1 !h-[5px]"><div class="bar-fill" data-w="${wb}" style="width:${instant ? wb + "%" : 0};background:${C.slate}"></div></div></div>
            <div class="flex items-center gap-2 text-[10.5px] text-slate-500"><span class="w-12">${t("kpi.after")}</span><div class="bar-track flex-1 !h-[5px]"><div class="bar-fill" data-w="${wa}" style="width:${instant ? wa + "%" : 0};background:${toneHex[c.tone]}"></div></div></div>
          </div>`;
      }
      return `
        <div class="glass card-hover p-5 relative overflow-hidden">
          <div class="absolute -right-10 -top-10 h-28 w-28 rounded-full" style="background:radial-gradient(circle, ${toneHex[c.tone]}33, transparent 70%)"></div>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="flex h-8 w-8 items-center justify-center rounded-lg" style="background:${toneHex[c.tone]}1f;border:1px solid ${toneHex[c.tone]}44"><i data-lucide="${c.icon}" class="h-4 w-4" style="color:${toneHex[c.tone]}"></i></div>
              <span class="label-xs !text-slate-400">${c.label}</span>
            </div>
            <span class="badge ${c.chipClass} !text-[9.5px]">${c.chip}</span>
          </div>
          <div class="mono mt-4 text-[34px] font-semibold leading-none text-white tracking-tight" id="kpi-${i}">0</div>
          <div class="mt-2 text-[12px] text-slate-400">${c.sub}</div>
          ${visual}
        </div>`;
    }).join("");
    cards.forEach((c, i) => tween($(`#kpi-${i}`), c.value, { decimals: c.decimals, suffix: c.suffix || "", duration: instant ? 0 : 1300, from: 0 }));
    if (!instant) setTimeout(() => $$("#kpi-grid .bar-fill").forEach((b) => (b.style.width = `${b.dataset.w}%`)), 150);
    icons();
  }

  // ---------------------------------------------------------------------------
  // VIEW 1 · Scenarios & controls
  // ---------------------------------------------------------------------------
  function renderScenarios() {
    const iconFor = { A: "triangle-alert", B: "briefcase-business", C: "user-round" };
    $("#scenario-pills").innerHTML = state.ov.scenarios.map((s) => `
      <button data-scenario="${s.id}" class="pill ${state.scenario === s.id ? "on" : ""} group flex min-w-[240px] flex-1 items-center gap-3 rounded-xl border hairline px-3.5 py-2.5 text-left">
        <span class="mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border hairline text-[12px] font-semibold text-indigo-200 bg-white/[.03]">${s.id}</span>
        <span class="min-w-0">
          <span class="flex items-center gap-1.5 text-[13px] font-bold text-white"><i data-lucide="${iconFor[s.id] || "user"}" class="h-3.5 w-3.5 text-indigo-300"></i>${t(`sc${s.id}.name`)}</span>
          <span class="block truncate text-[11.5px] text-slate-500">${t(`sc${s.id}.tag`)}</span>
        </span>
      </button>`).join("");
    $$("#scenario-pills .pill").forEach((p) => p.addEventListener("click", () => loadScenario(p.dataset.scenario)));
    icons();
  }

  function getSliders() {
    return [
      { key: "age", label: t("ctrl.age"), min: 17, max: 90, step: 1, fmt: (v) => `${v} ${t("ctrl.ageUnit")}` },
      { key: "hours_per_week", label: t("ctrl.hours"), min: 1, max: 99, step: 1, fmt: (v) => `${v} ${t("ctrl.hoursUnit")}` },
      { key: "capital_gain", label: t("ctrl.capGain"), min: 0, max: 30000, step: 1, fmt: (v) => `$${fmtInt(v)}` },
    ];
  }

  function getSelects() {
    return [
      { key: "education", label: t("ctrl.education"), opt: "education" },
      { key: "occupation", label: t("ctrl.occupation"), opt: "occupation" },
      { key: "marital_status", label: t("ctrl.marital"), opt: "marital_status", tag: "proxy" },
      { key: "relationship", label: t("ctrl.relationship"), opt: "relationship", tag: "proxy" },
      { key: "workclass", label: t("ctrl.workclass"), opt: "workclass" },
      { key: "race", label: t("ctrl.race"), opt: "race", tag: "protected" },
    ];
  }

  function sliderHTML(s) {
    return `
      <div>
        <div class="flex items-center justify-between mb-2">
          <label for="in-${s.key}" class="text-[12.5px] font-semibold text-slate-300">${s.label}</label>
          <span class="mono rounded-lg border hairline bg-white/[.03] px-2 py-0.5 text-[12px] font-semibold text-cyan-200" id="val-${s.key}">—</span>
        </div>
        <input type="range" class="fs-range" id="in-${s.key}" data-key="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" />
      </div>`;
  }

  function tagChip(tag) {
    if (!tag) return "";
    return tag === "protected"
      ? `<span class="text-[9.5px] font-bold uppercase tracking-wider text-rose-300/90">${t("ctrl.tagProtected")}</span>`
      : `<span class="text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90">${t("ctrl.tagProxy")}</span>`;
  }

  function renderControls() {
    const o = state.ov.options;
    const sliders = getSliders();
    const selects = getSelects();
    $("#controls").innerHTML = `
      <div>
        <div class="flex items-center justify-between mb-2"><span class="text-[12.5px] font-semibold text-slate-300">${t("ctrl.sex")}</span>${tagChip("protected")}</div>
        <div class="segmented" id="sex-toggle">
          <button data-sex="Male"><i data-lucide="user" class="h-4 w-4"></i>${t("ctrl.male")}</button>
          <button data-sex="Female"><i data-lucide="user-round" class="h-4 w-4"></i>${t("ctrl.female")}</button>
        </div>
      </div>
      ${sliders.map(sliderHTML).join("")}
      <div class="grid grid-cols-2 gap-3">
        ${selects.map((s) => `
          <div>
            <div class="flex items-center justify-between mb-1.5"><label for="in-${s.key}" class="text-[12px] font-semibold text-slate-400">${s.label}</label>${tagChip(s.tag)}</div>
            <select id="in-${s.key}" data-key="${s.key}" class="fs-select">${o[s.opt].map((v) => `<option value="${v}">${v}</option>`).join("")}</select>
          </div>`).join("")}
      </div>
      <details class="group rounded-xl border hairline bg-white/[.02] px-3.5 py-2.5">
        <summary class="flex cursor-pointer list-none items-center justify-between text-[12.5px] font-semibold text-slate-300">
          <span class="flex items-center gap-2"><i data-lucide="sliders-horizontal" class="h-3.5 w-3.5 text-slate-500"></i>${t("ctrl.advanced")}</span>
          <i data-lucide="chevron-down" class="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"></i>
        </summary>
        <div class="mt-3">${sliderHTML({ key: "capital_loss", label: t("ctrl.capLoss"), min: 0, max: 4356, step: 1 })}</div>
      </details>
      <div id="mode-block">
        <div class="flex items-center justify-between mb-2">
          <span class="text-[12.5px] font-semibold text-slate-300">${t("ctrl.cfMode")}</span>
          <span class="text-[10.5px] text-slate-500" title="${t("ctrl.whatChangesTip")}">${t("ctrl.whatChanges")}</span>
        </div>
        <div class="segmented" id="mode-toggle">
          <button data-mode="strict"><i data-lucide="lock" class="h-3.5 w-3.5"></i>${t("ctrl.strict")}</button>
          <button data-mode="proxy"><i data-lucide="repeat" class="h-3.5 w-3.5"></i>${t("ctrl.proxy")}</button>
        </div>
        <p class="mt-2 text-[11px] leading-relaxed text-slate-500" id="mode-help"></p>
      </div>`;

    sliders.concat([{ key: "capital_loss" }]).forEach((s) => {
      $(`#in-${s.key}`).addEventListener("input", (e) => setProfile({ [s.key]: +e.target.value }, { fromUser: true }));
    });
    selects.forEach((s) => $(`#in-${s.key}`).addEventListener("change", (e) => setProfile({ [s.key]: e.target.value }, { fromUser: true })));
    $$("#sex-toggle button").forEach((b) => b.addEventListener("click", () => setProfile({ sex: b.dataset.sex }, { fromUser: true })));
    $$("#mode-toggle button").forEach((b) => b.addEventListener("click", () => setProfile({ counterfactual_mode: b.dataset.mode }, { fromUser: true })));
    icons();
  }

  function syncControls() {
    const p = state.profile;
    if (!p) return;
    const allSliders = getSliders().concat([{ key: "capital_loss", fmt: (v) => `$${fmtInt(v)}` }]);
    allSliders.forEach((s) => {
      const el = $(`#in-${s.key}`);
      if (!el) return;
      el.value = p[s.key];
      const pctv = ((p[s.key] - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty("--pct", `${pctv}%`);
      $(`#val-${s.key}`).textContent = s.fmt ? s.fmt(p[s.key]) : p[s.key];
    });
    getSelects().forEach((s) => { const el = $(`#in-${s.key}`); if (el) el.value = p[s.key]; });
    $$("#sex-toggle button").forEach((b) => b.classList.toggle("on", b.dataset.sex === p.sex));
    $$("#mode-toggle button").forEach((b) => b.classList.toggle("on", b.dataset.mode === p.counterfactual_mode));
    const helpEl = $("#mode-help");
    if (helpEl) helpEl.textContent = p.counterfactual_mode === "strict" ? t("ctrl.helpStrict") : t("ctrl.helpProxy");
    $$("#scenario-pills .pill").forEach((b) => b.classList.toggle("on", b.dataset.scenario === state.scenario));
  }

  function setProfile(patch, { fromUser = false, immediate = false } = {}) {
    state.profile = { ...state.profile, ...patch };
    if (fromUser) state.scenario = null;
    syncControls();
    scheduleSimulate(immediate ? 0 : 110);
  }

  function loadScenario(id) {
    const s = state.ov.scenarios.find((x) => x.id === id);
    if (!s) return;
    state.scenario = id;
    state.profile = { ...state.profile, ...s.profile, counterfactual_mode: "strict" };
    syncControls();
    scheduleSimulate(0);
    $("#controls-card").classList.remove("flash");
    void $("#controls-card").offsetWidth;
    $("#controls-card").classList.add("flash");
  }

  // ---------------------------------------------------------------------------
  // VIEW 1 · Live inference
  // ---------------------------------------------------------------------------
  function scheduleSimulate(delay) {
    clearTimeout(state.timer);
    state.timer = setTimeout(simulate, delay);
  }

  async function simulate() {
    if (state.abort) state.abort.abort();
    state.abort = new AbortController();
    try {
      const res = await api("/api/simulate", { method: "POST", body: JSON.stringify(state.profile), signal: state.abort.signal });
      state.lastResult = res;
      renderSimulation(res);
    } catch (err) {
      if (err.name !== "AbortError") console.error(err);
    }
  }

  function buildCfCards() {
    const card = (key, label, icon) => `
      <div class="glass p-5 transition-all duration-300" id="cf-${key}">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2.5">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl border hairline bg-white/[.03]"><i data-lucide="${icon}" class="h-4 w-4 text-slate-200"></i></div>
            <div>
              <div class="text-[14px] font-bold text-white">${label}</div>
              <div class="text-[11px] text-slate-500" id="cf-${key}-meta">—</div>
            </div>
          </div>
          <span id="cf-${key}-tag"></span>
        </div>
        ${["base", "fair"].map((m) => `
          <div class="${m === "fair" ? "mt-4 pt-4 border-t hairline" : ""}">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[12px] font-semibold text-slate-400 flex items-center gap-1.5">
                <i data-lucide="${m === "base" ? "cpu" : "shield-check"}" class="h-3.5 w-3.5 ${m === "base" ? "text-indigo-300" : "text-emerald-300"}"></i>
                ${m === "base" ? t("cf.baseModel") : t("cf.fairModel")}
              </span>
              <span id="cf-${key}-${m}-dec"></span>
            </div>
            <div class="flex items-end justify-between mb-2">
              <span class="mono text-[30px] font-semibold leading-none text-white" id="cf-${key}-${m}-val">0.0%</span>
              <span class="text-[10.5px] text-slate-500 mb-1">${m === "base" ? t("cf.baseProbSub") : t("cf.fairProbSub")}</span>
            </div>
            <div class="bar-track"><div class="bar-fill ${m === "base" ? "fill-base" : "fill-fair"}" id="cf-${key}-${m}-bar" style="width:0%"></div><div class="bar-threshold" style="left:50%"></div></div>
          </div>`).join("")}
      </div>`;
    $("#cf-cards").innerHTML = card("male", t("cf.maleTitle"), "user") + card("female", t("cf.femaleTitle"), "user-round");
    icons();
  }

  const decisionChip = (d) => d
    ? `<span class="badge badge-ok !text-[9.5px]"><i data-lucide="circle-check" class="h-3 w-3"></i>&gt; $50K</span>`
    : `<span class="badge !text-[9.5px]" style="color:#CBD5E1;border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.04)"><i data-lucide="circle-minus" class="h-3 w-3"></i>≤ $50K</span>`;

  function renderSimulation(res, { instant = false } = {}) {
    const cf = res.counterfactual;
    const sel = state.profile.sex.toLowerCase();
    $("#rail-latency").textContent = `${res.latency_ms.toFixed(0)} ms`;

    ["male", "female"].forEach((k) => {
      const r = cf[k];
      tween($(`#cf-${k}-base-val`), r.base_prob * 100, { decimals: 1, suffix: "%", duration: instant ? 0 : 600 });
      tween($(`#cf-${k}-fair-val`), r.fair_score * 100, { decimals: 1, suffix: "%", duration: instant ? 0 : 600 });
      $(`#cf-${k}-base-bar`).style.width = `${r.base_prob * 100}%`;
      $(`#cf-${k}-fair-bar`).style.width = `${r.fair_score * 100}%`;
      $(`#cf-${k}-base-dec`).innerHTML = decisionChip(r.base_decision);
      $(`#cf-${k}-fair-dec`).innerHTML = decisionChip(r.fair_decision);
      $(`#cf-${k}-meta`).textContent = `${t("cf.relPrefix")}: ${r.relationship}`;
      const isSel = k === sel;
      $(`#cf-${k}`).classList.toggle("ring-glow", isSel);
      $(`#cf-${k}-tag`).innerHTML = isSel
        ? `<span class="badge badge-info !text-[9.5px]"><span class="dot"></span>${t("cf.submitted")}</span>`
        : `<span class="badge !text-[9.5px] text-slate-400 border-white/10">${t("cf.counterfactual")}</span>`;
    });

    renderVerdict(cf);
    updateCfChart(cf);
    renderDrivers(res.drivers);
    icons();
  }

  function verdictCopy(cf) {
    if (cf.baseline_flip && !cf.fair_flip) return { title: t("verdict.PR.title"), detail: t("verdict.PR.detail") };
    if (cf.baseline_flip && cf.fair_flip) return { title: t("verdict.TE1.title"), detail: t("verdict.TE1.detail") };
    if (!cf.baseline_flip && cf.fair_flip) return { title: t("verdict.TE2.title"), detail: t("verdict.TE2.detail") };
    return { title: t("verdict.CO.title"), detail: t("verdict.CO.detail") };
  }

  function renderVerdict(cf) {
    const v = cf.verdict;
    const copy = verdictCopy(cf);
    const tone = {
      PARITY_RESTORED: { icon: "shield-check", color: "#10B981", glow: "rgba(16,185,129,.18)" },
      CONSISTENT: { icon: "badge-check", color: "#818CF8", glow: "rgba(99,102,241,.16)" },
      THRESHOLD_EFFECT: { icon: "split", color: "#F59E0B", glow: "rgba(245,158,11,.16)" },
    }[v.code];
    const badges = [];
    if (cf.baseline_flip) {
      badges.push(`<span class="badge badge-bias"><span class="dot"></span>${t("verdict.biasDetected")}</span>`);
      badges.push(`<span class="badge badge-flip"><i data-lucide="repeat" class="h-3 w-3"></i>${t("verdict.decisionFlipped")}</span>`);
    }
    if (v.code === "PARITY_RESTORED") badges.push(`<span class="badge badge-ok"><i data-lucide="sparkles" class="h-3 w-3"></i>${t("verdict.parityRestored")}</span>`);
    if (v.code === "CONSISTENT") badges.push(`<span class="badge badge-ok"><i data-lucide="circle-check" class="h-3 w-3"></i>${t("verdict.fairnessVerified")}</span>`);
    if (v.code === "THRESHOLD_EFFECT") badges.push(`<span class="badge badge-flip"><i data-lucide="split" class="h-3 w-3"></i>${t("verdict.thresholdEffect")}</span>`);

    const gapCls = Math.abs(cf.baseline_gap_pp) >= 10 ? "text-rose-300" : Math.abs(cf.baseline_gap_pp) >= 3 ? "text-amber-300" : "text-slate-200";
    const el = $("#verdict");
    el.style.background = `linear-gradient(110deg, ${tone.glow}, rgba(255,255,255,.02) 55%)`;
    el.style.borderColor = `${tone.color}55`;
    el.innerHTML = `
      <div class="flex flex-wrap items-center gap-5">
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style="background:${tone.color}22;border:1px solid ${tone.color}66"><i data-lucide="${tone.icon}" class="h-6 w-6" style="color:${tone.color}"></i></div>
        <div class="min-w-[260px] flex-1">
          <div class="flex flex-wrap items-center gap-2 mb-1.5">${badges.join("")}</div>
          <div class="text-[16px] font-bold text-white">${copy.title}</div>
          <div class="text-[12.5px] text-slate-400">${copy.detail}</div>
        </div>
        <div class="grid grid-cols-3 gap-5 text-right">
          <div><div class="label-xs">${t("verdict.baseGap")}</div><div class="mono text-[22px] font-semibold ${gapCls}">${cf.baseline_gap_pp >= 0 ? "+" : ""}${cf.baseline_gap_pp.toFixed(1)}<span class="text-[12px] text-slate-500"> pp</span></div></div>
          <div><div class="label-xs">${t("verdict.baseCol")}</div><div class="text-[13px] font-bold mt-1.5 ${cf.baseline_flip ? "text-rose-300" : "text-emerald-300"}">${cf.baseline_flip ? t("verdict.unequal") : t("verdict.equal")}</div></div>
          <div><div class="label-xs">${t("verdict.fairCol")}</div><div class="text-[13px] font-bold mt-1.5 ${cf.fair_flip ? "text-amber-300" : "text-emerald-300"}">${cf.fair_flip ? t("verdict.unequal") : t("verdict.equal")}</div></div>
        </div>
      </div>`;
  }

  function initCfChart() {
    makeChart("cf-chart", {
      type: "bar",
      data: {
        labels: [t("cf.chartBase"), t("cf.chartFair")],
        datasets: [
          { label: t("ctrl.male"), data: [0, 0], backgroundColor: gradient("rgba(79,70,229,.55)", C.indigoSoft), borderRadius: 8, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.7 },
          { label: t("ctrl.female"), data: [0, 0], backgroundColor: gradient("rgba(8,145,178,.55)", C.cyanSoft), borderRadius: 8, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.7 },
        ],
      },
      options: {
        layout: { padding: { top: 18 } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%`, stepSize: 25 }, grid: { color: "rgba(255,255,255,.05)" } },
          x: { grid: { display: false }, ticks: { color: "#CBD5E1", font: { weight: "600" } } },
        },
        plugins: {
          legend: { position: "top", align: "end" },
          valueLabels: { enabled: true, formatter: (v) => `${v.toFixed(1)}%` },
          refLine: { value: 50, label: t("cf.thresholdLine"), color: "rgba(251,191,36,.75)" },
          tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.raw.toFixed(1)}%` } },
        },
      },
    });
  }

  function updateCfChart(cf) {
    const ch = state.charts["cf-chart"];
    if (!ch) return;
    ch.data.datasets[0].data = [cf.male.base_prob * 100, cf.male.fair_score * 100];
    ch.data.datasets[1].data = [cf.female.base_prob * 100, cf.female.fair_score * 100];
    ch.update();
  }

  function renderDrivers(drivers) {
    const max = Math.max(...drivers.map((d) => Math.abs(d.shap)), 0.0001);
    $("#drivers").innerHTML = drivers.map((d) => {
      const w = (Math.abs(d.shap) / max) * 50;
      const pos = d.shap >= 0;
      const col = KIND_COLOR[d.kind];
      const lbl = t(`feat.${d.feature}`) !== `feat.${d.feature}` ? t(`feat.${d.feature}`) : d.label;
      return `
        <div class="group">
          <div class="flex items-center justify-between text-[11.5px] mb-1">
            <span class="truncate text-slate-300"><span class="font-semibold text-white">${lbl}</span> <span class="text-slate-500">= ${d.value}</span></span>
            <span class="mono font-semibold ${pos ? "text-emerald-300" : "text-rose-300"}">${pos ? "+" : ""}${d.shap.toFixed(3)}</span>
          </div>
          <div class="relative h-[7px] rounded-full bg-white/[.05]">
            <div class="absolute top-[-3px] bottom-[-3px] left-1/2 w-px bg-white/20"></div>
            <div class="absolute top-0 h-full rounded-full transition-all duration-500" style="background:${col};box-shadow:0 0 10px ${col}66;${pos ? `left:50%;width:${w}%` : `right:50%;width:${w}%`}"></div>
          </div>
        </div>`;
    }).join("") + `<div class="flex justify-between text-[10px] text-slate-600 pt-1"><span>${t("shap.pushLow")}</span><span>${t("shap.pushHigh")}</span></div>`;
  }

  VIEW_INIT.overview = () => { initCfChart(); if (state.lastResult) updateCfChart(state.lastResult.counterfactual); };

  // ---------------------------------------------------------------------------
  // VIEW 2 · EDA
  // ---------------------------------------------------------------------------
  function summaryValue(prefix) {
    const row = state.ov.dataset.summary.find((r) => r.Metric.startsWith(prefix));
    return row ? row.Value : "—";
  }

  VIEW_INIT.eda = () => {
    const d = state.ov.dataset;
    const ratio = d.class_balance.low / d.class_balance.high;
    const stats = [
      { label: t("eda.raw"), value: summaryValue("Raw Records"), icon: "database" },
      { label: t("eda.clean"), value: summaryValue("Cleaned Records"), icon: "sparkles", sub: `${summaryValue("Rows Dropped")} ${t("eda.dropped")}` },
      { label: t("eda.split"), value: `${summaryValue("Training Set")} / ${summaryValue("Test Set")}`, icon: "split", sub: t("eda.splitSub") },
      { label: t("eda.rate"), value: `${d.overall_rate.toFixed(2)}%`, icon: "percent", sub: t("eda.rateSub") },
      { label: t("eda.imb"), value: `${ratio.toFixed(2)} : 1`, icon: "scale", sub: `${fmtInt(d.class_balance.low)} vs ${fmtInt(d.class_balance.high)}` },
    ];
    $("#eda-stats").innerHTML = stats.map((s) => `
      <div class="glass card-hover p-4">
        <div class="flex items-center gap-2 label-xs"><i data-lucide="${s.icon}" class="h-3.5 w-3.5 text-indigo-300"></i>${s.label}</div>
        <div class="mono mt-2 text-[20px] font-semibold text-white">${s.value}</div>
        ${s.sub ? `<div class="text-[11px] text-slate-500 mt-0.5">${s.sub}</div>` : ""}
      </div>`).join("");
    icons();

    const avg = d.overall_rate;
    const male = d.by_sex.find((r) => r.group === "Male");
    const female = d.by_sex.find((r) => r.group === "Female");
    $("#sex-ratio").textContent = `${(male.rate / female.rate).toFixed(2)}×`;

    const sexLabel = (g) => (g === "Male" ? t("ctrl.male") : g === "Female" ? t("ctrl.female") : g);
    makeChart("sex-chart", {
      type: "bar",
      data: {
        labels: d.by_sex.map((r) => `${sexLabel(r.group)} (n=${fmtInt(r.count)})`),
        datasets: [{
          data: d.by_sex.map((r) => r.rate),
          backgroundColor: [gradient("rgba(79,70,229,.45)", C.indigoSoft), gradient("rgba(225,29,72,.35)", C.rose)],
          borderRadius: 10, borderSkipped: false, barPercentage: 0.55,
        }],
      },
      options: {
        layout: { padding: { top: 22 } },
        scales: { y: { min: 0, max: 40, ticks: { callback: (v) => `${v}%` } }, x: { grid: { display: false }, ticks: { color: "#E2E8F0", font: { weight: "700" } } } },
        plugins: {
          legend: { display: false },
          valueLabels: { enabled: true, formatter: (v) => `${v.toFixed(2)}%`, color: "#fff" },
          refLine: { value: avg, label: `${t("eda.avg")} ${avg.toFixed(2)}%`, color: "rgba(251,191,36,.75)" },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.toFixed(2)}% ${t("eda.earnHigh")}` } },
        },
      },
    });

    const race = [...d.by_race].sort((a, b) => b.rate - a.rate);
    makeChart("race-chart", {
      type: "bar",
      data: {
        labels: race.map((r) => r.group),
        datasets: [{
          data: race.map((r) => r.rate),
          backgroundColor: race.map((r) => (r.rate >= avg ? "rgba(129,140,248,.85)" : "rgba(251,113,133,.75)")),
          borderRadius: 8, borderSkipped: false, barPercentage: 0.6,
        }],
      },
      options: {
        indexAxis: "y",
        layout: { padding: { right: 56 } },
        scales: { x: { min: 0, max: 35, ticks: { callback: (v) => `${v}%` } }, y: { grid: { display: false }, ticks: { color: "#E2E8F0", font: { weight: "600" } } } },
        plugins: {
          legend: { display: false },
          valueLabels: { enabled: true, formatter: (v) => `${v.toFixed(2)}%` },
          refLine: { value: avg, axis: "x", label: `${t("eda.avg")} ${avg.toFixed(1)}%`, color: "rgba(251,191,36,.75)" },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.toFixed(2)}% · n=${fmtInt(race[c.dataIndex].count)}` } },
        },
      },
    });

    makeChart("edu-chart", {
      type: "bar",
      data: {
        labels: d.by_education.map((r) => r.group),
        datasets: [{
          data: d.by_education.map((r) => r.rate),
          backgroundColor: gradient("rgba(6,182,212,.35)", C.indigoSoft),
          borderRadius: 6, borderSkipped: false, barPercentage: 0.75,
        }],
      },
      options: {
        scales: { y: { min: 0, max: 85, ticks: { callback: (v) => `${v}%` } }, x: { grid: { display: false }, ticks: { maxRotation: 45, minRotation: 45, font: { size: 10.5 } } } },
        plugins: {
          legend: { display: false },
          refLine: { value: avg, label: `${t("eda.avg")} ${avg.toFixed(1)}%`, color: "rgba(251,191,36,.75)" },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.toFixed(2)}% · n=${fmtInt(d.by_education[c.dataIndex].count)}` } },
        },
      },
    });

    makeChart("occ-chart", {
      type: "bar",
      data: {
        labels: d.by_occupation.map((r) => r.group),
        datasets: [{
          data: d.by_occupation.map((r) => r.rate),
          backgroundColor: d.by_occupation.map((r) => (r.rate >= avg ? "rgba(52,211,153,.8)" : "rgba(100,116,139,.6)")),
          borderRadius: 5, borderSkipped: false, barPercentage: 0.72,
        }],
      },
      options: {
        indexAxis: "y",
        layout: { padding: { right: 48 } },
        scales: { x: { min: 0, max: 60, ticks: { callback: (v) => `${v}%` } }, y: { grid: { display: false }, ticks: { font: { size: 10.5 } } } },
        plugins: {
          legend: { display: false },
          valueLabels: { enabled: true, formatter: (v) => `${v.toFixed(1)}%` },
          refLine: { value: avg, axis: "x", color: "rgba(251,191,36,.75)" },
        },
      },
    });

    renderGallery("eda");
  };

  // ---------------------------------------------------------------------------
  // VIEW 3 · Models & XAI
  // ---------------------------------------------------------------------------
  const shapKind = (f) => (/^(Sex|Race)/.test(f) ? "protected" : /^(Marital Status|Relationship)/.test(f) ? "proxy" : "economic");

  VIEW_INIT.models = () => {
    const models = [...state.ov.models];
    const metrics = ["Accuracy", "Precision", "Recall", "F1-Score", "ROC-AUC"];
    const best = Object.fromEntries(metrics.map((m) => [m, Math.max(...models.map((r) => r[m]))]));
    $("#model-table").innerHTML = `
      <thead><tr><th>${t("v3.colModel")}</th>${metrics.map((m) => `<th class="!text-right">${t(`m.${m}`)}</th>`).join("")}</tr></thead>
      <tbody>${models.map((r, i) => `
        <tr>
          <td><div class="flex items-center gap-2.5">
            <span class="mono flex h-6 w-6 items-center justify-center rounded-md border hairline text-[11px] ${i === 0 ? "text-amber-300 border-amber-400/40" : "text-slate-400"}">${i + 1}</span>
            <span class="font-semibold text-white">${r.Model}</span>${i === 0 ? `<span class="badge badge-ok !text-[9px] !py-0.5">${t("v3.deployed")}</span>` : ""}
          </div></td>
          ${metrics.map((m) => `<td class="mono !text-right ${r[m] === best[m] ? "text-emerald-300 font-semibold" : "text-slate-300"}">${r[m].toFixed(4)}</td>`).join("")}
        </tr>`).join("")}</tbody>`;

    const palette = { XGBoost: [C.indigo, C.indigoSoft], "Random Forest": ["#0E7490", C.cyanSoft], "Logistic Regression": ["#475569", "#94A3B8"] };
    makeChart("model-chart", {
      type: "bar",
      data: {
        labels: metrics.map((m) => t(`m.${m}`)),
        datasets: models.map((r) => ({
          label: r.Model, data: metrics.map((m) => r[m]),
          backgroundColor: gradient(`${palette[r.Model][0]}99`, palette[r.Model][1]),
          borderRadius: 6, borderSkipped: false, barPercentage: 0.8, categoryPercentage: 0.72,
        })),
      },
      options: {
        scales: { y: { min: 0.5, max: 1, ticks: { stepSize: 0.1 } }, x: { grid: { display: false }, ticks: { color: "#CBD5E1", font: { weight: "600" } } } },
        plugins: { legend: { position: "top", align: "end" }, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.raw.toFixed(4)}` } } },
      },
    });

    const shap = state.ov.shap.slice(0, 10);
    makeChart("shap-chart", {
      type: "bar",
      data: {
        labels: shap.map((r) => r.Feature),
        datasets: [{
          data: shap.map((r) => r.Mean_Abs_SHAP),
          backgroundColor: shap.map((r) => KIND_COLOR[shapKind(r.Feature)]),
          borderRadius: 6, borderSkipped: false, barPercentage: 0.72,
        }],
      },
      options: {
        indexAxis: "y",
        layout: { padding: { right: 52 } },
        scales: { x: { min: 0, max: 1.25, ticks: { stepSize: 0.25 } }, y: { grid: { display: false }, ticks: { color: "#E2E8F0", font: { size: 11 } } } },
        plugins: {
          legend: { display: false },
          valueLabels: { enabled: true, formatter: (v) => v.toFixed(4) },
          tooltip: { callbacks: { label: (c) => ` Mean |SHAP| ${c.raw.toFixed(4)} · ${t(`legend.${shapKind(shap[c.dataIndex].Feature)}`)}` } },
        },
      },
    });

    const all = state.ov.shap;
    const rank = (f) => all.findIndex((r) => r.Feature === f) + 1;
    const val = (f) => (all.find((r) => r.Feature === f) || {}).Mean_Abs_SHAP || 0;
    const rSex = rank("Sex: Female");
    const insights = [
      { tone: C.amber, icon: "crown", title: t("xai.c1.title"), big: val("Marital Status: Married-civ-spouse").toFixed(4), body: t("xai.c1.body") },
      { tone: C.rose, icon: "user-round-x", title: state.lang === "tr" ? `${t("xai.c2.title")}${rSex}. sırada` : `${t("xai.c2.title")}${rSex}`, big: val("Sex: Female").toFixed(4), body: t("xai.c2.body") },
      { tone: C.cyan, icon: "eye-off", title: t("xai.c3.title"), big: `#${rank("Relationship: Husband")} · #${rank("Relationship: Wife")}`, body: t("xai.c3.body") },
    ];
    $("#xai-insights").innerHTML = insights.map((s) => `
      <div class="glass card-hover p-5">
        <div class="flex items-center gap-2.5 mb-3">
          <div class="flex h-8 w-8 items-center justify-center rounded-lg" style="background:${s.tone}1f;border:1px solid ${s.tone}55"><i data-lucide="${s.icon}" class="h-4 w-4" style="color:${s.tone}"></i></div>
          <div class="text-[13.5px] font-bold text-white">${s.title}</div>
        </div>
        <div class="mono text-[24px] font-semibold" style="color:${s.tone}">${s.big}</div>
        <p class="mt-2 text-[12.5px] leading-relaxed text-slate-400">${s.body}</p>
      </div>`).join("");
    icons();
    renderGallery("models");
  };

  // ---------------------------------------------------------------------------
  // VIEW 4 · Fairness audit
  // ---------------------------------------------------------------------------
  function stageRow(attr, stage) {
    return state.ov.fairness.comparison.find((r) => r["Sensitive Attribute"] === attr && r["Model Stage"] === stage);
  }
  const relChange = (b, a) => ((a - b) / b) * 100;

  function renderFairness() {
    const attr = state.attr;
    const [b, eo, dp] = STAGES.map((s) => stageRow(attr, s));
    const k = state.ov.kpis;

    const cards = attr === "Sex"
      ? [
          { label: t("v4.fk.eodEo"), from: b.EOD, to: eo.EOD, delta: `${relChange(b.EOD, eo.EOD).toFixed(1)}%`, tone: "#10B981", icon: "shield-check" },
          { label: t("v4.fk.dpdEo"), from: b.DPD, to: eo.DPD, delta: `${relChange(b.DPD, eo.DPD).toFixed(1)}%`, tone: C.cyan, icon: "users" },
          { label: t("v4.fk.accEo"), from: b.Accuracy, to: eo.Accuracy, delta: `${((eo.Accuracy - b.Accuracy) * 100).toFixed(2)} pp`, tone: "#F59E0B", icon: "gauge", isPct: true },
        ]
      : [
          { label: t("v4.fk.wbEo"), from: k.wb_tpr_gap_before, to: k.wb_tpr_gap_after, delta: `${relChange(k.wb_tpr_gap_before, k.wb_tpr_gap_after).toFixed(1)}%`, tone: "#10B981", icon: "git-compare", unit: " pp" },
          { label: t("v4.fk.dpdDp"), from: b.DPD, to: dp.DPD, delta: `${relChange(b.DPD, dp.DPD).toFixed(1)}%`, tone: C.cyan, icon: "users" },
          { label: t("v4.fk.eodDp"), from: b.EOD, to: dp.EOD, delta: `${relChange(b.EOD, dp.EOD).toFixed(1)}% · ${((dp.Accuracy - b.Accuracy) * 100).toFixed(2)} pp ${t("v4.fk.accShort")}`, tone: C.violet, icon: "shield-check" },
        ];
    const f = (c, v) => (c.isPct ? `${(v * 100).toFixed(2)}%` : c.unit ? `${v.toFixed(2)}${c.unit}` : v.toFixed(4));
    $("#fair-kpis").innerHTML = cards.map((c) => `
      <div class="glass card-hover p-5">
        <div class="flex items-center justify-between">
          <span class="flex items-center gap-2 label-xs !text-slate-400"><i data-lucide="${c.icon}" class="h-3.5 w-3.5" style="color:${c.tone}"></i>${c.label}</span>
          <span class="badge !text-[9.5px]" style="color:${c.tone};border-color:${c.tone}55;background:${c.tone}14">${c.delta}</span>
        </div>
        <div class="mt-3 flex items-baseline gap-3 mono">
          <span class="text-[15px] text-slate-500 line-through decoration-slate-600">${f(c, c.from)}</span>
          <i data-lucide="arrow-right" class="h-4 w-4 text-slate-600 self-center"></i>
          <span class="text-[28px] font-semibold text-white">${f(c, c.to)}</span>
        </div>
      </div>`).join("");

    // Disparity chart
    makeChart("disparity-chart", {
      type: "bar",
      data: {
        labels: [t("v4.dpdLabel"), t("v4.eodLabel")],
        datasets: STAGES.map((s) => {
          const r = stageRow(attr, s);
          return { label: t(`stageShort.${s}`), data: [r.DPD, r.EOD], backgroundColor: STAGE_COLOR[s], borderRadius: 7, borderSkipped: false, barPercentage: 0.78, categoryPercentage: 0.66 };
        }),
      },
      options: {
        layout: { padding: { top: 20 } },
        scales: { y: { min: 0, max: attr === "Sex" ? 0.4 : 0.6, ticks: { stepSize: 0.1 } }, x: { grid: { display: false }, ticks: { color: "#E2E8F0", font: { weight: "600" } } } },
        plugins: { legend: { position: "top", align: "end" }, valueLabels: { enabled: true, formatter: (v) => v.toFixed(4) } },
      },
    });

    // Pareto chart
    const align = { "Baseline (Unmitigated)": "left", "Mitigated (Equalized Odds)": "left", "Mitigated (Demographic Parity)": "right" };
    makeChart("pareto-chart", {
      type: "scatter",
      data: {
        datasets: STAGES.map((s) => {
          const r = stageRow(attr, s);
          const lbl = t(`stageShort.${s}`);
          return {
            label: lbl,
            data: [{ x: r.EOD, y: r.Accuracy * 100, label: lbl, sub: `EOD ${r.EOD.toFixed(4)} · ${(r.Accuracy * 100).toFixed(2)}%`, align: align[s] }],
            backgroundColor: STAGE_COLOR[s], borderColor: "#fff", borderWidth: 2, pointRadius: 9, pointHoverRadius: 12,
          };
        }),
      },
      options: {
        layout: { padding: { left: 10, right: 20, top: 10 } },
        scales: {
          x: { min: 0, max: attr === "Sex" ? 0.4 : 0.6, title: { display: true, text: t("v4.paretoX"), color: "#94A3B8" } },
          y: { min: 84, max: 87.5, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: t("v4.paretoY"), color: "#94A3B8" } },
        },
        plugins: {
          legend: { display: false }, pointLabels: { enabled: true },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.label}: EOD ${c.raw.x.toFixed(4)}, ${t("v4.paretoY")} ${c.raw.y.toFixed(2)}%` } },
        },
      },
    });

    // Subgroup TPR
    const key = attr.toLowerCase();
    const before = state.ov.fairness.subgroups[`${key}_before`];
    const after = state.ov.fairness.subgroups[`${key}_after`];
    const afterMap = Object.fromEntries(after.map((r) => [r[attr], r]));
    const attrDisp = t(`attr.${attr}`);
    $("#subgroup-badge").textContent = `${attrDisp} · ${before.length} ${t("v4.groups")}`;
    const groupDisp = (g) => (attr === "Sex" ? (g === "Male" ? t("ctrl.male") : g === "Female" ? t("ctrl.female") : g) : g);
    makeChart("tpr-chart", {
      type: "bar",
      data: {
        labels: before.map((r) => groupDisp(r[attr])),
        datasets: [
          { label: t("v4.baseTpr"), data: before.map((r) => r.TPR * 100), backgroundColor: "rgba(100,116,139,.75)", borderRadius: 6, borderSkipped: false, barPercentage: 0.8, categoryPercentage: 0.62 },
          { label: t("v4.eoTpr"), data: before.map((r) => afterMap[r[attr]].TPR * 100), backgroundColor: gradient("rgba(8,145,178,.6)", C.emerald), borderRadius: 6, borderSkipped: false, barPercentage: 0.8, categoryPercentage: 0.62 },
        ],
      },
      options: {
        layout: { padding: { top: 20 } },
        scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } }, x: { grid: { display: false }, ticks: { color: "#E2E8F0", font: { weight: "600", size: 11 } } } },
        plugins: { legend: { position: "top", align: "end" }, valueLabels: { enabled: true, formatter: (v) => `${v.toFixed(1)}` } },
      },
    });

    const arrow = (a, z, d = 4, mul = 1, suf = "") => `<span class="text-slate-500">${(a * mul).toFixed(d)}${suf}</span> <span class="text-slate-600">→</span> <span class="text-white">${(z * mul).toFixed(d)}${suf}</span>`;
    $("#subgroup-table").innerHTML = `
      <thead><tr><th>${attrDisp}</th><th class="!text-right">n</th><th class="!text-right">${t("v4.colSelRate")}</th><th class="!text-right">TPR</th><th class="!text-right">FPR</th></tr></thead>
      <tbody>${before.map((r) => {
        const a = afterMap[r[attr]];
        const small = r.Count < 100;
        return `<tr>
          <td><span class="font-semibold text-white">${groupDisp(r[attr])}</span>${small ? ` <span class="badge badge-flip !text-[9px] !py-0.5 ml-1" title="${t("v4.smallNTip")}">${t("v4.smallN")}</span>` : ""}</td>
          <td class="mono !text-right text-slate-300">${fmtInt(r.Count)}</td>
          <td class="mono !text-right">${arrow(r["Selection Rate"], a["Selection Rate"], 1, 100, "%")}</td>
          <td class="mono !text-right">${arrow(r.TPR, a.TPR, 1, 100, "%")}</td>
          <td class="mono !text-right">${arrow(r.FPR, a.FPR, 1, 100, "%")}</td>
        </tr>`;
      }).join("")}</tbody>`;

    $("#sample-warning").innerHTML = attr === "Sex"
      ? `<div class="flex items-center gap-2.5 mb-3"><div class="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 border border-violet-400/40"><i data-lucide="infinity" class="h-4 w-4 text-violet-300"></i></div><div class="text-[13.5px] font-bold text-white">${t("v4.impTitle")}</div></div>
         <p class="text-[12.5px] leading-relaxed text-slate-400">${t("v4.impBody", { dpd: dp.DPD.toFixed(4), eod: dp.EOD.toFixed(4) })}</p>`
      : `<div class="flex items-center gap-2.5 mb-3"><div class="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-400/40"><i data-lucide="triangle-alert" class="h-4 w-4 text-amber-300"></i></div><div class="text-[13.5px] font-bold text-white">${t("v4.varTitle")}</div></div>
         <p class="text-[12.5px] leading-relaxed text-slate-400">${t("v4.varBody", { bEod: b.EOD.toFixed(4), eoEod: eo.EOD.toFixed(4) })}</p>`;
    icons();
  }

  function renderThresholds() {
    const th = state.ov.fairness.thresholds;
    if (!th.length) { $("#threshold-cards").innerHTML = `<p class="text-[12px] text-slate-500">${t("v4.thUnavailable")}</p>`; return; }
    $("#threshold-cards").innerHTML = th.map((item) => {
      const col = item.group === "Female" ? C.rose : C.indigoSoft;
      const gLabel = item.group === "Female" ? t("ctrl.female") : item.group === "Male" ? t("ctrl.male") : item.group;
      return `
        <div class="rounded-xl border hairline bg-white/[.02] p-3.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[13px] font-bold text-white flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${col}"></span>${gLabel}</span>
            <span class="mono text-[18px] font-semibold" style="color:${col}">≈ ${item.effective_threshold.toFixed(3)}</span>
          </div>
          <div class="bar-track !h-[6px]"><div class="bar-fill" style="width:${item.effective_threshold * 100}%;background:${col}"></div><div class="bar-threshold" style="left:50%"></div></div>
          <div class="mt-2 text-[11px] text-slate-500 mono">${t("v4.thThresholds")} ${item.operations.map((o) => `${o.threshold.toFixed(3)}·p=${o.p.toFixed(2)}`).join(" | ")}${item.p_ignore > 0 ? ` · ${t("v4.thRandom")} ${(item.p_ignore * 100).toFixed(1)}%` : ""}</div>
        </div>`;
    }).join("") + `<p class="text-[11.5px] leading-relaxed text-slate-500">${t("v4.thExplain")}</p>`;
  }

  function renderFairTable() {
    const rows = state.ov.fairness.comparison;
    $("#fair-table").innerHTML = `
      <thead><tr><th>${t("v4.colAttr")}</th><th>${t("v4.colStage")}</th><th class="!text-right">${t("m.Accuracy")}</th><th class="!text-right">F1</th><th class="!text-right">DPD</th><th class="!text-right">EOD</th><th class="!text-right">${t("v4.colDeltaAcc")}</th></tr></thead>
      <tbody>${rows.map((r) => `
        <tr>
          <td class="font-semibold text-white">${t(`attr.${r["Sensitive Attribute"]}`)}</td>
          <td><span class="inline-flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${STAGE_COLOR[r["Model Stage"]]}"></span>${t(`stage.${r["Model Stage"]}`)}</span></td>
          <td class="mono !text-right">${r.Accuracy.toFixed(4)}</td>
          <td class="mono !text-right">${r["F1-Score"].toFixed(4)}</td>
          <td class="mono !text-right">${r.DPD.toFixed(4)}</td>
          <td class="mono !text-right">${r.EOD.toFixed(4)}</td>
          <td class="mono !text-right ${r["Accuracy Delta"] < 0 ? "text-amber-300" : "text-slate-400"}">${r["Accuracy Delta"] === 0 ? "—" : (r["Accuracy Delta"] * 100).toFixed(2) + " pp"}</td>
        </tr>`).join("")}</tbody>`;
  }

  function setFairAttr(attr) {
    if (!["Sex", "Race"].includes(attr)) return;
    state.attr = attr;
    $$("#attr-toggle button").forEach((x) => x.classList.toggle("on", x.dataset.attr === attr));
    if (state.initialized.has("fairness")) renderFairness();
  }

  VIEW_INIT.fairness = () => {
    $$("#attr-toggle button").forEach((b) => b.addEventListener("click", () => setFairAttr(b.dataset.attr)));
    renderFairness();
    renderThresholds();
    renderFairTable();
    renderGallery("fairness");
  };

  // ---------------------------------------------------------------------------
  // Figure galleries & lightbox
  // ---------------------------------------------------------------------------
  function renderGallery(view) {
    const figs = state.ov.figures.filter((f) => f.view === view);
    const root = $(`[data-gallery="${view}"]`);
    if (!root) return;
    root.innerHTML = figs.map((f, i) => `
      <button class="fig-tile glass card-hover overflow-hidden text-left" data-i="${i}">
        <div class="aspect-[16/10] overflow-hidden bg-white m-2 mb-0 rounded-xl"><img src="/figures/${f.file}" alt="${figTitle(f)}" loading="lazy" class="h-full w-full object-contain p-2" /></div>
        <div class="flex items-center justify-between p-4">
          <div><div class="label-xs">${f.id.toUpperCase()}</div><div class="text-[13.5px] font-bold text-white mt-0.5">${figTitle(f)}</div></div>
          <span class="flex h-8 w-8 items-center justify-center rounded-lg border hairline text-slate-300"><i data-lucide="expand" class="h-4 w-4"></i></span>
        </div>
      </button>`).join("");
    $$(".fig-tile", root).forEach((tile) => tile.addEventListener("click", () => openLightbox(figs, +tile.dataset.i)));
    icons();
  }

  function openLightbox(group, index) {
    state.lb = { group, index };
    showLightboxFigure();
    $("#lightbox").classList.remove("hidden-lb");
  }
  function showLightboxFigure() {
    const f = state.lb.group[state.lb.index];
    const title = figTitle(f);
    $("#lb-img").src = `/figures/${f.file}`;
    $("#lb-img").alt = title;
    $("#lb-title").textContent = title;
    $("#lb-id").textContent = `${f.id.toUpperCase()} · 300 DPI · ${state.lb.index + 1} / ${state.lb.group.length}`;
    $("#lb-download").href = `/figures/${f.file}`;
    $("#lb-download").setAttribute("download", f.file);
  }
  function stepLightbox(d) {
    const n = state.lb.group.length;
    if (!n) return;
    state.lb.index = (state.lb.index + d + n) % n;
    showLightboxFigure();
  }
  function closeLightbox() { $("#lightbox").classList.add("hidden-lb"); }

  function bindLightbox() {
    $("#lb-close").addEventListener("click", closeLightbox);
    $("#lb-prev").addEventListener("click", () => stepLightbox(-1));
    $("#lb-next").addEventListener("click", () => stepLightbox(1));
    $("#lightbox").addEventListener("click", (e) => { if (e.target.id === "lightbox") closeLightbox(); });
  }

  // ---------------------------------------------------------------------------
  // Interactive 16-Step Spotlight Guided Tour (Bilingual EN / TR)
  // ---------------------------------------------------------------------------
  const TOUR_STEPS = [
    {
      view: "overview",
      selector: "#hero-header",
      placement: "bottom",
      en: {
        title: "Welcome to FairScore AI Studio",
        desc: "An offline-capable FastAPI + XGBoost + Fairlearn governance platform running locally on localhost:8000. All models, Tailwind styles, Chart.js visuals, and fonts are served locally with zero external CDN dependencies.",
      },
      tr: {
        title: "FairScore AI Stüdyosuna Hoş Geldin",
        desc: "localhost:8000 üzerinde çalışan, %100 çevrimdışı (offline) FastAPI + XGBoost + Fairlearn yönetişim platformu. Tüm modeller, Tailwind stilleri, Chart.js grafikleri ve fontlar dış CDN bağlantısı olmadan yerel sunucudan sunulur.",
      },
    },
    {
      view: "overview",
      selector: "#kpi-grid",
      placement: "bottom",
      en: {
        title: "Executive KPI Banner",
        desc: "Summarizes our four headline empirical results on the held-out test set (n = 9,045): XGBoost 0.9270 ROC-AUC, 86.61% baseline accuracy, a 95.4% reduction in Gender Equalized Odds Difference (0.0961 → 0.0044), and an accuracy cost of just -0.92 percentage points.",
      },
      tr: {
        title: "Yönetici KPI Özeti",
        desc: "9.045 kişilik test setindeki dört ana bulguyu özetler: XGBoost 0.9270 ROC-AUC, %86.61 referans doğruluk, Cinsiyet Equalized Odds Farkında (EOD) %95.4 düşüş (0.0961 → 0.0044) ve yalnızca -0.92 yüzde puanlık doğruluk maliyeti.",
      },
    },
    {
      view: "overview",
      selector: "#scenario-pills-card",
      placement: "bottom",
      onEnter: () => { if (state.scenario !== "A") loadScenario("A"); },
      en: {
        title: "1-Click Calibrated Demo Scenarios (A / B / C)",
        desc: "Instantly loads three benchmark customer profiles (also bound to keys A, B, and C): Scenario A ('Ceteris Paribus Bias Trap': 48yo Divorced Bachelors Exec-managerial, 50h/wk), Scenario B ('High-Capital Executive'), and Scenario C ('Early-Career Service Associate').",
      },
      tr: {
        title: "Tek Tık Kalibre Demo Senaryoları (A / B / C)",
        desc: "Klavyedeki A, B ve C tuşlarıyla da çalışan üç hazır profili anında yükler: Senaryo A ('Ceteris Paribus Önyargı Tuzağı': 48 yaş, Boşanmış, Lisans mezunu Yönetici, 50 sa/hf), Senaryo B ('Yüksek Sermayeli Yönetici') ve Senaryo C ('Kariyer Başı Hizmet Çalışanı').",
      },
    },
    {
      view: "overview",
      selector: "#controls-card",
      placement: "right",
      en: {
        title: "Live Customer Profile Controls (Zero-Submit UI)",
        desc: "Every slider and dropdown triggers a 110ms debounced POST /api/simulate request backed by an AbortController to cancel stale calls — re-scoring the profile and its opposite-sex counterpart in ~30ms without a Submit button or page reload.",
      },
      tr: {
        title: "Canlı Müşteri Kontrol Paneli (Submit Butonsuz)",
        desc: "Her slider ve menü değişimi, eski istekleri iptal eden AbortController destekli 110 ms debounce ile POST /api/simulate çağrısı başlatır; sayfa yenilemeden veya Submit butonuna basmadan ~30 ms içinde hem seçili profili hem karşı cinsiyet karşılığını skorlar.",
      },
    },
    {
      view: "overview",
      selector: "#mode-block",
      placement: "right",
      en: {
        title: "Strict vs. Proxy-Consistent Counterfactual Toggle",
        desc: "Controls how the opposite-sex counterfactual is constructed. 'Strict' flips only Sex while holding all other 12 features identical (pure ceteris paribus). 'Proxy-consistent' also co-swaps gendered household roles (Husband ↔ Wife) to mirror real-world proxy correlation.",
      },
      tr: {
        title: "Saf (Strict) vs. Vekil-Uyumlu Karşıolgusal Mod",
        desc: "Karşı cinsiyet ikizinin nasıl üretileceğini belirler. 'Saf (Strict)' yalnızca Cinsiyeti değiştirip diğer 12 özelliği birebir sabit tutar. 'Vekil-Uyumlu' ise gerçek verideki vekil korelasyonunu yansıtmak için hane rolünü de (Husband ↔ Wife) birlikte çevirir.",
      },
    },
    {
      view: "overview",
      selector: "#cf-cards",
      placement: "bottom",
      onEnter: () => { if (state.scenario !== "A") loadScenario("A"); },
      en: {
        title: "Side-by-Side Male vs. Female Counterfactual Cards",
        desc: "Compares Baseline XGBoost against the Fairlearn Equalized Odds model simultaneously for Male and Female counterparts. Under Scenario A, Baseline XGBoost scores Male at 66.0% (> $50K) vs. Female at 44.8% (≤ $50K) — a 21.2 pp penalty that flips the decision — while Equalized Odds approves both.",
      },
      tr: {
        title: "Yan Yana Erkek vs. Kadın Karşıolgusal Kartları",
        desc: "Referans XGBoost ile Fairlearn Equalized Odds modelini Erkek ve Kadın ikizleri için aynı anda kıyaslar. Senaryo A'da Referans XGBoost erkeğe %66.0 (> $50K Onay), birebir aynı özgeçmişli kadına %44.8 (≤ $50K Red) verirken (+21.2 puan fark); Equalized Odds her ikisini de onaylar.",
      },
    },
    {
      view: "overview",
      selector: "#cf-chart-card",
      placement: "top",
      en: {
        title: "Verdict Banner & Grouped Counterfactual Chart",
        desc: "Visualizes Male and Female scores across Baseline XGBoost and the Fair Model against the 50% decision threshold line, paired with semantic governance badges above (BIAS DETECTED, DECISION FLIPPED, PARITY RESTORED, or FAIRNESS VERIFIED).",
      },
      tr: {
        title: "Karar Rozetleri & Gruplu Karşılaştırma Grafiği",
        desc: "Erkek ve Kadın skorlarını Referans XGBoost ve Adil Model üzerinde %50 karar eşiği çizgisine karşı görselleştirir; üstteki yönetişim panelinde ise Önyargı Tespit Edildi, Karar Tersine Döndü ve Eşitlik Sağlandı rozetlerini üretir.",
      },
    },
    {
      view: "overview",
      selector: "#drivers-card",
      placement: "left",
      en: {
        title: "Live Per-Prediction TreeSHAP Risk Drivers",
        desc: "Runs native C++ exact TreeSHAP (pred_contribs=True) on every request, aggregating one-hot contributions back to the 13 original attributes and color-coding Protected (pink), Proxy (amber), and Economic (indigo) drivers pushing toward ≤$50K or >$50K.",
      },
      tr: {
        title: "Canlı Tekil TreeSHAP Risk Sürücüleri",
        desc: "Her istekte XGBoost'un yerleşik C++ TreeSHAP motorunu (pred_contribs=True) çalıştırır; One-Hot katkılarını 13 ana özelliğe toplar ve kararı ≤$50K veya >$50K yönüne iten Korunan (pembe), Vekil (kehribar) ve Ekonomik (indigo) faktörleri anlık çizer.",
      },
    },
    {
      view: "overview",
      selector: "#nav",
      placement: "right",
      fixed: true,
      en: {
        title: "Sidebar Navigation Rail & Keys 1 – 4",
        desc: "Switches instantaneously across all four analytical workspaces via mouse click or keyboard shortcuts 1, 2, 3, and 4, lazy-initializing Chart.js canvases on first visit.",
      },
      tr: {
        title: "Sol Navigasyon Rayı & 1 – 4 Kısayolları",
        desc: "Fare tıklaması veya klavyedeki 1, 2, 3 ve 4 tuşlarıyla dört analitik çalışma alanı arasında sıfır gecikmeyle geçiş yapar; her sekmenin Chart.js grafiklerini ilk ziyarette otomatik başlatır.",
      },
    },
    {
      view: "eda",
      selector: "#eda-demographics-grid",
      placement: "bottom",
      en: {
        title: "View 2 — Historical Bias Lab",
        desc: "Renders interactive Chart.js breakdowns computed directly from the 45,222 cleaned UCI Adult records — exposing the 2.75× gender base-rate disparity (31.25% Male vs. 11.36% Female earning >$50K) and up to 2.3× racial disparity embedded in the raw labels.",
      },
      tr: {
        title: "Görünüm 2 — Tarihsel Önyargı Laboratuvarı",
        desc: "45.222 temizlenmiş UCI Adult kaydından hesaplanan interaktif grafikleri sunar: ham etiketlerdeki 2.75 katlık cinsiyet uçurumunu (%31.25 Erkek vs. %11.36 Kadın >$50K oranı) ve 2.3 kata varan ırksal taban oran farkını gözler önüne serer.",
      },
    },
    {
      view: "eda",
      selector: '[data-gallery="eda"]',
      placement: "top",
      en: {
        title: "300 DPI Publication Figures & Lightbox",
        desc: "Every analytical tab embeds our print-grade 300 DPI Matplotlib figures (fig1–fig9). Clicking any tile opens a full-resolution lightbox supporting ← / → arrow navigation, Esc to close, and 1-click PNG download.",
      },
      tr: {
        title: "300 DPI Yayın Grafikleri & Tam Ekran Lightbox",
        desc: "Her sekmenin altında baskı kalitesindeki 300 DPI Matplotlib şekilleri (fig1–fig9) yer alır. Herhangi bir karta tıklayarak tam ekran açabilir, ← / → ok tuşlarıyla gezebilir ve tek tıkla PNG olarak indirebilirsin.",
      },
    },
    {
      view: "models",
      selector: "#leaderboard-card",
      placement: "right",
      en: {
        title: "View 3 — Predictive Models Leaderboard",
        desc: "Benchmarks Logistic Regression, Random Forest, and XGBoost inside a leak-free ColumnTransformer pipeline on the held-out test set (n = 9,045), highlighting winning metrics in emerald green.",
      },
      tr: {
        title: "Görünüm 3 — Tahminleyici Model Liderlik Tablosu",
        desc: "Veri sızıntısız ColumnTransformer hattında eğitilen Logistic Regression, Random Forest ve XGBoost modellerini 9.045 kişilik test setinde karşılaştırır; en yüksek metrikleri zümrüt yeşiliyle vurgular (XGBoost 5 metriğin 4'ünde liderdir).",
      },
    },
    {
      view: "models",
      selector: "#global-shap-card",
      placement: "left",
      en: {
        title: "Global TreeSHAP & The Proxy Variable Trap",
        desc: "Ranks the Top 10 global XGBoost drivers by Mean |SHAP|. Proves quantitatively why 'fairness through unawareness' fails: Marital Status: Married-civ-spouse is #1 (1.0207), Sex: Female is #8 (0.1297), and Relationship: Husband/Wife (#10 / #14) explicitly encode gender.",
      },
      tr: {
        title: "Global TreeSHAP & Vekil Değişken Tuzağı",
        desc: "En güçlü 10 XGBoost özelliğini Ortalama |SHAP| değerine göre sıralar. Sadece Sex sütununu silmenin neden işe yaramadığını kanıtlar: Married-civ-spouse #1 (1.0207), Sex: Female #8 (0.1297) ve Husband/Wife (#10 / #14) cinsiyeti vekil olarak kodlar.",
      },
    },
    {
      view: "fairness",
      selector: "#thresholds-card",
      placement: "left",
      onEnter: () => setFairAttr("Sex"),
      en: {
        title: "View 4 — Fairness Audit & Learned Thresholds",
        desc: "Displays the exact group-specific decision thresholds learned by Fairlearn's ThresholdOptimizer(equalized_odds) on the 36,177 training rows: Male effective threshold rises to ≈ 0.5673 while Female drops to ≈ 0.2261 to equalize subgroup TPR (~62%) and FPR (~6.4%).",
      },
      tr: {
        title: "Görünüm 4 — Adalet Denetimi & Öğrenilmiş Eşikler",
        desc: "Fairlearn ThresholdOptimizer(equalized_odds) tarafından 36.177 eğitim satırında öğrenilen gerçek grup eşiklerini gösterir: TPR (~%62) ve FPR (~%6.4) oranlarını eşitlemek için Erkek eşiği ≈ 0.5673'e yükseltilirken Kadın eşiği ≈ 0.2261'e çekilir.",
      },
    },
    {
      view: "fairness",
      selector: "#attr-toggle",
      placement: "bottom",
      onEnter: () => setFairAttr("Race"),
      en: {
        title: "Sex / Race Protected Attribute Switch",
        desc: "Re-renders all View 4 disparity charts, Pareto trade-offs, and subgroup tables between Sex and Race. On Race, Equalized Odds narrows the White–Black TPR gap by 74.5% (14.76 pp → 3.77 pp) while highlighting finite-sample variance in small cohorts (Other n = 80; Amer-Indian-Eskimo n = 90).",
      },
      tr: {
        title: "Cinsiyet / Irk Korunan Özellik Anahtarı",
        desc: "Görünüm 4'teki tüm eşitsizlik grafiklerini, Pareto noktalarını ve alt grup tablolarını Cinsiyet ve Irk arasında anında değiştirir. Irk seçiminde Beyaz–Siyah TPR farkının %74.5 kapandığını (14.76 → 3.77 puan) ve küçük grup (Other n=80) varyansını gösterir.",
      },
    },
    {
      view: "overview",
      selector: "#present-btn",
      placement: "bottom",
      fixed: true,
      onEnter: () => { if (state.scenario !== "A") loadScenario("A"); },
      en: {
        title: "Presentation Mode (Key F) & Language Toggle (Key L)",
        desc: "Collapses the left rail into a compact icon bar, expands the studio canvas to 1680px, and enters browser fullscreen. You can switch the entire studio and this tour between EN and TR anytime via the header EN | TR pill or key L.",
      },
      tr: {
        title: "Sunum Modu (F Tuşu) & Dil Anahtarı (L Tuşu)",
        desc: "Sol menüyü kompakt ikon çubuğuna daraltır, çalışma alanını 1680px genişliğe büyütür ve tam ekrana geçer. Üst bardaki EN | TR düğmesi veya klavyedeki L tuşuyla tüm arayüzü ve bu rehber turunu istediğin an İngilizce ↔ Türkçe değiştirebilirsin.",
      },
    },
  ];

  function applySpotlightCutout(r) {
    const veil = $("#tour-veil");
    const ring = $("#tour-ring");
    if (!r) {
      veil.style.clipPath = "none";
      veil.style.background = "rgba(4, 7, 13, 0.78)";
      ring.style.opacity = "0";
      return;
    }
    veil.style.background = "rgba(4, 7, 13, 0.06)";
    ring.style.opacity = "1";
    ring.style.left = `${r.left}px`;
    ring.style.top = `${r.top}px`;
    ring.style.width = `${r.width}px`;
    ring.style.height = `${r.height}px`;
    const L = r.left, T = r.top, R = r.left + r.width, B = r.top + r.height;
    veil.style.clipPath = `polygon(0% 0%, 0% 100%, ${L}px 100%, ${L}px ${T}px, ${R}px ${T}px, ${R}px ${B}px, ${L}px ${B}px, ${L}px 100%, 100% 100%, 100% 0%)`;
  }

  function targetSpotlightRect(el) {
    if (!el) return null;
    const raw = el.getBoundingClientRect();
    const pad = 8;
    const left = clamp(raw.left - pad, 6, window.innerWidth - 12);
    const top = clamp(raw.top - pad, 6, window.innerHeight - 12);
    const right = clamp(raw.right + pad, left + 24, window.innerWidth - 6);
    const bottom = clamp(raw.bottom + pad, top + 24, window.innerHeight - 6);
    return { left, top, width: right - left, height: bottom - top };
  }

  function positionTourCard(r, preferred = "bottom") {
    const card = $("#tour-card");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth || 400;
    const ch = card.offsetHeight || 225;
    const gap = 16;
    const margin = 16;

    if (!r) {
      card.style.left = `${Math.max(margin, (vw - cw) / 2)}px`;
      card.style.top = `${Math.max(margin, (vh - ch) / 2)}px`;
      return;
    }

    const space = {
      bottom: vh - (r.top + r.height) - gap - margin,
      top: r.top - gap - margin,
      right: vw - (r.left + r.width) - gap - margin,
      left: r.left - gap - margin,
    };

    const fits = (side) =>
      (side === "bottom" || side === "top") ? space[side] >= ch : space[side] >= cw;

    const order = [preferred, "right", "left", "bottom", "top"];
    let chosen = order.find(fits);
    if (!chosen) {
      chosen = ["right", "left", "bottom", "top"].sort((a, b) => space[b] - space[a])[0];
    }

    let left, top;
    if (chosen === "bottom") {
      top = r.top + r.height + gap;
      left = r.left + r.width / 2 - cw / 2;
    } else if (chosen === "top") {
      top = r.top - ch - gap;
      left = r.left + r.width / 2 - cw / 2;
    } else if (chosen === "right") {
      left = r.left + r.width + gap;
      top = r.top + Math.min(24, r.height / 4);
    } else {
      left = r.left - cw - gap;
      top = r.top + Math.min(24, r.height / 4);
    }

    card.style.left = `${clamp(left, margin, Math.max(margin, vw - cw - margin))}px`;
    card.style.top = `${clamp(top, margin, Math.max(margin, vh - ch - margin))}px`;
  }

  function tweenSpotlight(toRect, preferred) {
    cancelAnimationFrame(state.tour.raf);
    const from = state.tour.rect || toRect;
    if (!toRect) {
      state.tour.rect = null;
      applySpotlightCutout(null);
      positionTourCard(null, preferred);
      return;
    }
    const t0 = performance.now();
    const dur = state.tour.rect ? 240 : 0;
    const ease = (p) => 1 - Math.pow(1 - p, 3);
    const frame = (now) => {
      const p = dur === 0 ? 1 : clamp((now - t0) / dur, 0, 1);
      const e = ease(p);
      const cur = {
        left: from.left + (toRect.left - from.left) * e,
        top: from.top + (toRect.top - from.top) * e,
        width: from.width + (toRect.width - from.width) * e,
        height: from.height + (toRect.height - from.height) * e,
      };
      state.tour.rect = cur;
      applySpotlightCutout(cur);
      if (p === 1) positionTourCard(toRect, preferred);
      if (p < 1) state.tour.raf = requestAnimationFrame(frame);
    };
    positionTourCard(toRect, preferred);
    state.tour.raf = requestAnimationFrame(frame);
  }

  function syncSpotlightInstant() {
    if (!state.tour.open) return;
    const step = TOUR_STEPS[state.tour.step];
    const el = step?.selector ? $(step.selector) : null;
    const r = targetSpotlightRect(el);
    state.tour.rect = r;
    applySpotlightCutout(r);
    positionTourCard(r, step?.placement || "bottom");
  }

  function renderTourCardContent(idx) {
    const step = TOUR_STEPS[idx];
    const copy = step[state.lang] || step.en;
    const total = TOUR_STEPS.length;
    $("#tour-step-badge").textContent = t("tour.stepOf", { i: idx + 1, n: total });
    $("#tour-view-badge").textContent = t(`tour.vb.${step.view}`);
    $("#tour-title").textContent = copy.title;
    $("#tour-desc").textContent = copy.desc;
    $("#tour-prev").disabled = idx === 0;
    $("#tour-next").innerHTML = idx === total - 1 ? `<span>${t("tour.finish")}</span>` : `<span>${t("tour.next")}</span>`;

    $("#tour-dots").innerHTML = TOUR_STEPS.map((_, i) => `
      <button type="button" data-tour-dot="${i}" title="${t("tour.goStep")} ${i + 1}"
        class="h-1.5 rounded-full transition-all duration-300 ${i === idx ? "w-6 bg-cyan-300" : i < idx ? "w-2 bg-indigo-400/70 hover:bg-indigo-300" : "w-2 bg-white/15 hover:bg-white/35"}"></button>
    `).join("");
    $$("#tour-dots [data-tour-dot]").forEach((dot) =>
      dot.addEventListener("click", () => goToTourStep(+dot.dataset.tourDot))
    );
  }

  function goToTourStep(idx) {
    const total = TOUR_STEPS.length;
    const clamped = clamp(idx, 0, total - 1);
    state.tour.step = clamped;
    const step = TOUR_STEPS[clamped];

    closeLightbox();
    $("#shortcuts").classList.add("hidden-lb");

    const viewChanged = state.view !== step.view;
    if (viewChanged) setView(step.view);
    if (step.onEnter) step.onEnter();

    renderTourCardContent(clamped);

    setTimeout(() => {
      if (!state.tour.open) return;
      const el = step.selector ? $(step.selector) : null;
      if (el && !step.fixed) {
        const raw = el.getBoundingClientRect();
        const needsScroll = raw.top < 84 || raw.bottom > window.innerHeight - 24;
        if (needsScroll) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          cancelAnimationFrame(state.tour.trackRaf);
          const start = performance.now();
          const track = (now) => {
            if (!state.tour.open) return;
            syncSpotlightInstant();
            if (now - start < 520) state.tour.trackRaf = requestAnimationFrame(track);
          };
          state.tour.trackRaf = requestAnimationFrame(track);
          return;
        }
      }
      tweenSpotlight(targetSpotlightRect(el), step.placement);
    }, viewChanged ? 60 : 15);
  }

  function startTour(startIdx = 0) {
    $("#tour-toast").classList.add("hidden-lb");
    state.tour.open = true;
    state.tour.rect = null;
    $("#tour-layer").classList.remove("hidden-lb");
    icons();
    goToTourStep(startIdx);
  }

  function closeTour(markSeen = true) {
    state.tour.open = false;
    cancelAnimationFrame(state.tour.raf);
    cancelAnimationFrame(state.tour.trackRaf);
    $("#tour-layer").classList.add("hidden-lb");
    if (markSeen) {
      try { localStorage.setItem(TOUR_STORAGE_KEY, "1"); } catch (_) { /* ignore storage errors */ }
    }
  }

  function nextTourStep() {
    if (state.tour.step >= TOUR_STEPS.length - 1) closeTour(true);
    else goToTourStep(state.tour.step + 1);
  }

  function prevTourStep() {
    if (state.tour.step > 0) goToTourStep(state.tour.step - 1);
  }

  function bindTour() {
    $("#tour-btn")?.addEventListener("click", () => startTour(0));
    $("#tour-prev")?.addEventListener("click", prevTourStep);
    $("#tour-next")?.addEventListener("click", nextTourStep);
    $("#tour-skip")?.addEventListener("click", () => closeTour(true));
    $("#tour-skip-top")?.addEventListener("click", () => closeTour(true));
    $("#tour-toast-start")?.addEventListener("click", () => startTour(0));
    $("#tour-toast-close")?.addEventListener("click", () => $("#tour-toast").classList.add("hidden-lb"));
    window.addEventListener("resize", syncSpotlightInstant, { passive: true });
    window.addEventListener("scroll", syncSpotlightInstant, { passive: true });
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  async function boot() {
    setupCharts();
    bindChrome();
    bindLightbox();
    bindTour();
    setLanguage(state.lang, { initial: true });
    icons();
    try {
      state.ov = await api("/api/overview");
    } catch (err) {
      $("#boot-msg").textContent = t("boot.unreachable");
      console.error(err);
      return;
    }
    $("#top-n").textContent = fmtInt(state.ov.dataset.n_clean);

    renderKPIs();
    renderScenarios();
    renderControls();
    buildCfCards();
    const a = state.ov.scenarios.find((s) => s.id === "A");
    state.profile = { ...a.profile, counterfactual_mode: "strict" };
    state.scenario = "A";
    syncControls();

    const initial = (location.hash || "#overview").slice(1);
    state.initialized.add("overview");
    VIEW_INIT.overview();
    setView(VIEW_KEYS.includes(initial) ? initial : "overview", false);
    await simulate();

    const bootEl = $("#boot");
    bootEl.style.opacity = "0";
    setTimeout(() => {
      bootEl.remove();
      let seen = false;
      try { seen = localStorage.getItem(TOUR_STORAGE_KEY) === "1"; } catch (_) { /* ignore */ }
      if (!seen) startTour(0);
      else $("#tour-toast")?.classList.remove("hidden-lb");
    }, 500);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
