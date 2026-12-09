/* =============================================================================
   FairScore AI — Algorithmic Fairness & Income Intelligence Studio
   Frontend controller (vanilla JS + Chart.js + Lucide, fully offline)
   ============================================================================= */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Constants & state
  // ---------------------------------------------------------------------------
  const C = {
    indigo: "#6366F1", indigoSoft: "#818CF8", cyan: "#06B6D4", cyanSoft: "#67E8F9",
    emerald: "#34D399", amber: "#FBBF24", rose: "#FB7185", violet: "#A78BFA",
    slate: "#64748B", text: "#E2E8F0", muted: "#94A3B8",
  };
  const KIND_COLOR = { protected: C.rose, proxy: C.amber, economic: C.indigoSoft };
  const VIEW_TITLES = {
    overview: "Executive Overview & Live Fairness Simulator",
    eda: "Exploratory Data & Historical Bias Lab",
    models: "Predictive Models & Explainable AI (SHAP)",
    fairness: "Algorithmic Fairness Audit & Mitigation Trade-off",
  };
  const STAGES = ["Baseline (Unmitigated)", "Mitigated (Equalized Odds)", "Mitigated (Demographic Parity)"];
  const STAGE_SHORT = { "Baseline (Unmitigated)": "Baseline", "Mitigated (Equalized Odds)": "Equalized Odds", "Mitigated (Demographic Parity)": "Demographic Parity" };
  const STAGE_COLOR = { "Baseline (Unmitigated)": C.slate, "Mitigated (Equalized Odds)": C.cyan, "Mitigated (Demographic Parity)": C.violet };

  const state = {
    ov: null,
    profile: null,
    scenario: null,
    attr: "Sex",
    charts: {},
    initialized: new Set(),
    view: "overview",
    lb: { group: [], index: 0 },
    abort: null,
    timer: null,
    lastResult: null,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const icons = () => window.lucide && window.lucide.createIcons();
  const fmtInt = (n) => Number(n).toLocaleString("en-US");
  const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  async function api(path, opts = {}) {
    const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
    if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
    return res.json();
  }

  // Smooth numeric tween used by KPI cards and live probabilities
  function tween(el, to, { decimals = 1, prefix = "", suffix = "", duration = 900, from } = {}) {
    if (!el) return;
    const start = from ?? parseFloat(el.dataset.v ?? "0");
    const t0 = performance.now();
    el.dataset.v = to;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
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
  // Navigation, presentation mode, shortcuts
  // ---------------------------------------------------------------------------
  const VIEW_INIT = {};

  function setView(view, push = true) {
    if (!VIEW_TITLES[view]) view = "overview";
    state.view = view;
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    $$("#nav .nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $("#view-title").textContent = VIEW_TITLES[view];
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
    $("#present-label").textContent = on ? "Exit Presentation" : "Presentation Mode";
    $("#present-icon").setAttribute("data-lucide", on ? "minimize-2" : "maximize-2");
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

  const SHORTCUTS = [
    ["1 – 4", "Switch views"], ["F", "Toggle presentation mode"], ["A / B / C", "Load demo scenario"],
    ["M / W", "Set sex to Male / Female"], ["Esc", "Close lightbox / dialogs"], ["← / →", "Previous / next figure in lightbox"],
  ];

  function bindChrome() {
    $$("#nav .nav-item").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    $("#present-btn").addEventListener("click", () => togglePresentation());
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && document.body.classList.contains("presenting")) togglePresentation(false);
    });
    $("#shortcut-list").innerHTML = SHORTCUTS.map(([k, d]) =>
      `<div class="flex items-center justify-between"><span>${d}</span><span class="mono rounded-md border hairline px-2 py-0.5 text-[11.5px] text-slate-200">${k}</span></div>`).join("");
    $("#shortcuts-btn").addEventListener("click", () => $("#shortcuts").classList.toggle("hidden-lb"));
    $("#shortcuts-close")?.addEventListener("click", () => $("#shortcuts").classList.add("hidden-lb"));
    $("#shortcuts").addEventListener("click", (e) => {
      if (e.target.id === "shortcuts" || e.target.closest("[data-close-shortcuts]")) $("#shortcuts").classList.add("hidden-lb");
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      const lbOpen = !$("#lightbox").classList.contains("hidden-lb");
      if (e.key === "Escape") { closeLightbox(); $("#shortcuts").classList.add("hidden-lb"); return; }
      if (lbOpen) {
        if (e.key === "ArrowRight") stepLightbox(1);
        if (e.key === "ArrowLeft") stepLightbox(-1);
        return;
      }
      if (["input", "select", "textarea"].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (["1", "2", "3", "4"].includes(k)) setView(["overview", "eda", "models", "fairness"][+k - 1]);
      else if (k === "f") togglePresentation();
      else if (["a", "b", "c"].includes(k)) { setView("overview"); loadScenario(k.toUpperCase()); }
      else if (k === "m" || k === "w") { setProfile({ sex: k === "m" ? "Male" : "Female" }); }
    });
    window.addEventListener("hashchange", () => setView(location.hash.slice(1), false));
  }

  // ---------------------------------------------------------------------------
  // VIEW 1 · KPIs
  // ---------------------------------------------------------------------------
  function renderKPIs() {
    const k = state.ov.kpis;
    const models = state.ov.models;
    const rf = models.find((m) => m.Model === "Random Forest");
    const xgbRow = models.find((m) => m.Model === k.best_model);
    const cards = [
      {
        label: "ROC-AUC", icon: "target", tone: "indigo", value: k.roc_auc, decimals: 4,
        chip: `${k.best_model}`, chipClass: "badge-info",
        sub: `+${(k.roc_auc - rf["ROC-AUC"]).toFixed(4)} vs. Random Forest`,
        meter: k.roc_auc,
      },
      {
        label: "Baseline Accuracy", icon: "gauge", tone: "cyan", value: k.accuracy * 100, decimals: 2, suffix: "%",
        chip: `F1 ${k.f1.toFixed(4)}`, chipClass: "badge-cyan",
        sub: `Recall ${(xgbRow.Recall * 100).toFixed(2)}% · Precision ${(xgbRow.Precision * 100).toFixed(2)}%`,
        meter: k.accuracy,
      },
      {
        label: "Gender EOD", icon: "shield-check", tone: "emerald", value: k.eod_reduction_pct, decimals: 1, suffix: "%",
        chip: "Fairness Verified", chipClass: "badge-ok",
        sub: `<span class="mono">${k.eod_before.toFixed(4)} → ${k.eod_after.toFixed(4)}</span> Equalized Odds Diff.`,
        compare: [k.eod_before, k.eod_after],
      },
      {
        label: "Accuracy Trade-off", icon: "trending-down", tone: "amber", value: k.accuracy_cost_pp, decimals: 2, suffix: " pp",
        chip: "< 1 pp cost", chipClass: "badge-flip",
        sub: `<span class="mono">${(k.accuracy * 100).toFixed(2)}% → ${(k.accuracy_after * 100).toFixed(2)}%</span> after mitigation`,
        compare: [k.accuracy, k.accuracy_after], compareIsAccuracy: true,
      },
    ];
    const toneHex = { indigo: C.indigo, cyan: C.cyan, emerald: "#10B981", amber: "#F59E0B" };
    $("#kpi-grid").innerHTML = cards.map((c, i) => {
      let visual = "";
      if (c.meter != null) {
        visual = `<div class="bar-track mt-4 !h-[6px]"><div class="bar-fill" data-w="${c.meter * 100}" style="width:0;background:linear-gradient(90deg, ${toneHex[c.tone]}, ${C.cyanSoft})"></div></div>`;
      } else {
        const [b, a] = c.compare;
        const max = c.compareIsAccuracy ? 1 : b;
        visual = `
          <div class="mt-4 space-y-1.5">
            <div class="flex items-center gap-2 text-[10.5px] text-slate-500"><span class="w-12">Before</span><div class="bar-track flex-1 !h-[5px]"><div class="bar-fill" data-w="${(b / max) * 100}" style="width:0;background:${C.slate}"></div></div></div>
            <div class="flex items-center gap-2 text-[10.5px] text-slate-500"><span class="w-12">After</span><div class="bar-track flex-1 !h-[5px]"><div class="bar-fill" data-w="${Math.max((a / max) * 100, 1.2)}" style="width:0;background:${toneHex[c.tone]}"></div></div></div>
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
    cards.forEach((c, i) => tween($(`#kpi-${i}`), c.value, { decimals: c.decimals, suffix: c.suffix || "", duration: 1300, from: 0 }));
    setTimeout(() => $$("#kpi-grid .bar-fill").forEach((b) => (b.style.width = `${b.dataset.w}%`)), 150);
    icons();
  }

  // ---------------------------------------------------------------------------
  // VIEW 1 · Scenarios & controls
  // ---------------------------------------------------------------------------
  function renderScenarios() {
    const iconFor = { A: "triangle-alert", B: "briefcase-business", C: "user-round" };
    $("#scenario-pills").innerHTML = state.ov.scenarios.map((s) => `
      <button data-scenario="${s.id}" class="pill group flex min-w-[240px] flex-1 items-center gap-3 rounded-xl border hairline px-3.5 py-2.5 text-left">
        <span class="mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border hairline text-[12px] font-semibold text-indigo-200 bg-white/[.03]">${s.id}</span>
        <span class="min-w-0">
          <span class="flex items-center gap-1.5 text-[13px] font-bold text-white"><i data-lucide="${iconFor[s.id] || "user"}" class="h-3.5 w-3.5 text-indigo-300"></i>${s.name}</span>
          <span class="block truncate text-[11.5px] text-slate-500">${s.tagline}</span>
        </span>
      </button>`).join("");
    $$("#scenario-pills .pill").forEach((p) => p.addEventListener("click", () => loadScenario(p.dataset.scenario)));
    icons();
  }

  const SLIDERS = [
    { key: "age", label: "Age", min: 17, max: 90, step: 1, fmt: (v) => `${v} yrs` },
    { key: "hours_per_week", label: "Hours / Week", min: 1, max: 99, step: 1, fmt: (v) => `${v} h` },
    { key: "capital_gain", label: "Capital Gain", min: 0, max: 30000, step: 1, fmt: (v) => `$${fmtInt(v)}` },
  ];
  const SELECTS = [
    { key: "education", label: "Education", opt: "education" },
    { key: "occupation", label: "Occupation", opt: "occupation" },
    { key: "marital_status", label: "Marital Status", opt: "marital_status", tag: "proxy" },
    { key: "relationship", label: "Relationship", opt: "relationship", tag: "proxy" },
    { key: "workclass", label: "Workclass", opt: "workclass" },
    { key: "race", label: "Race", opt: "race", tag: "protected" },
  ];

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
      ? `<span class="text-[9.5px] font-bold uppercase tracking-wider text-rose-300/90">protected</span>`
      : `<span class="text-[9.5px] font-bold uppercase tracking-wider text-amber-300/90">proxy</span>`;
  }

  function renderControls() {
    const o = state.ov.options;
    $("#controls").innerHTML = `
      <div>
        <div class="flex items-center justify-between mb-2"><span class="text-[12.5px] font-semibold text-slate-300">Sex</span>${tagChip("protected")}</div>
        <div class="segmented" id="sex-toggle">
          <button data-sex="Male"><i data-lucide="user" class="h-4 w-4"></i>Male</button>
          <button data-sex="Female"><i data-lucide="user-round" class="h-4 w-4"></i>Female</button>
        </div>
      </div>
      ${SLIDERS.map(sliderHTML).join("")}
      <div class="grid grid-cols-2 gap-3">
        ${SELECTS.map((s) => `
          <div>
            <div class="flex items-center justify-between mb-1.5"><label for="in-${s.key}" class="text-[12px] font-semibold text-slate-400">${s.label}</label>${tagChip(s.tag)}</div>
            <select id="in-${s.key}" data-key="${s.key}" class="fs-select">${o[s.opt].map((v) => `<option value="${v}">${v}</option>`).join("")}</select>
          </div>`).join("")}
      </div>
      <details class="group rounded-xl border hairline bg-white/[.02] px-3.5 py-2.5">
        <summary class="flex cursor-pointer list-none items-center justify-between text-[12.5px] font-semibold text-slate-300">
          <span class="flex items-center gap-2"><i data-lucide="sliders-horizontal" class="h-3.5 w-3.5 text-slate-500"></i>Advanced</span>
          <i data-lucide="chevron-down" class="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"></i>
        </summary>
        <div class="mt-3">${sliderHTML({ key: "capital_loss", label: "Capital Loss", min: 0, max: 4356, step: 1 })}</div>
      </details>
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-[12.5px] font-semibold text-slate-300">Counterfactual Mode</span>
          <span class="text-[10.5px] text-slate-500" title="Strict: only sex changes. Proxy-consistent: Husband ↔ Wife also swaps, as it would in real data.">what changes?</span>
        </div>
        <div class="segmented" id="mode-toggle">
          <button data-mode="strict"><i data-lucide="lock" class="h-3.5 w-3.5"></i>Strict</button>
          <button data-mode="proxy"><i data-lucide="repeat" class="h-3.5 w-3.5"></i>Proxy-consistent</button>
        </div>
        <p class="mt-2 text-[11px] leading-relaxed text-slate-500" id="mode-help"></p>
      </div>`;

    SLIDERS.concat([{ key: "capital_loss" }]).forEach((s) => {
      $(`#in-${s.key}`).addEventListener("input", (e) => setProfile({ [s.key]: +e.target.value }, { fromUser: true }));
    });
    SELECTS.forEach((s) => $(`#in-${s.key}`).addEventListener("change", (e) => setProfile({ [s.key]: e.target.value }, { fromUser: true })));
    $$("#sex-toggle button").forEach((b) => b.addEventListener("click", () => setProfile({ sex: b.dataset.sex }, { fromUser: true })));
    $$("#mode-toggle button").forEach((b) => b.addEventListener("click", () => setProfile({ counterfactual_mode: b.dataset.mode }, { fromUser: true })));
    icons();
  }

  function syncControls() {
    const p = state.profile;
    const allSliders = SLIDERS.concat([{ key: "capital_loss", fmt: (v) => `$${fmtInt(v)}` }]);
    allSliders.forEach((s) => {
      const el = $(`#in-${s.key}`);
      el.value = p[s.key];
      const pctv = ((p[s.key] - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty("--pct", `${pctv}%`);
      $(`#val-${s.key}`).textContent = s.fmt ? s.fmt(p[s.key]) : p[s.key];
    });
    SELECTS.forEach((s) => ($(`#in-${s.key}`).value = p[s.key]));
    $$("#sex-toggle button").forEach((b) => b.classList.toggle("on", b.dataset.sex === p.sex));
    $$("#mode-toggle button").forEach((b) => b.classList.toggle("on", b.dataset.mode === p.counterfactual_mode));
    $("#mode-help").textContent = p.counterfactual_mode === "strict"
      ? "Only the Sex attribute is flipped — every other field, including Relationship, is held identical."
      : "Sex is flipped and gendered proxies follow (Husband ↔ Wife), mirroring how the proxy co-varies in real data.";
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
                ${m === "base" ? "Baseline XGBoost" : "Fair Model · Equalized Odds"}
              </span>
              <span id="cf-${key}-${m}-dec"></span>
            </div>
            <div class="flex items-end justify-between mb-2">
              <span class="mono text-[30px] font-semibold leading-none text-white" id="cf-${key}-${m}-val">0.0%</span>
              <span class="text-[10.5px] text-slate-500 mb-1">${m === "base" ? "P(income &gt; $50K)" : "P(approve) under fair policy"}</span>
            </div>
            <div class="bar-track"><div class="bar-fill ${m === "base" ? "fill-base" : "fill-fair"}" id="cf-${key}-${m}-bar" style="width:0%"></div><div class="bar-threshold" style="left:50%"></div></div>
          </div>`).join("")}
      </div>`;
    $("#cf-cards").innerHTML = card("male", "Male counterpart", "user") + card("female", "Female counterpart", "user-round");
    icons();
  }

  const decisionChip = (d) => d
    ? `<span class="badge badge-ok !text-[9.5px]"><i data-lucide="circle-check" class="h-3 w-3"></i>&gt; $50K</span>`
    : `<span class="badge !text-[9.5px]" style="color:#CBD5E1;border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.04)"><i data-lucide="circle-minus" class="h-3 w-3"></i>≤ $50K</span>`;

  function renderSimulation(res) {
    const cf = res.counterfactual;
    const sel = state.profile.sex.toLowerCase();
    $("#rail-latency").textContent = `${res.latency_ms.toFixed(0)} ms`;

    ["male", "female"].forEach((k) => {
      const r = cf[k];
      tween($(`#cf-${k}-base-val`), r.base_prob * 100, { decimals: 1, suffix: "%", duration: 600 });
      tween($(`#cf-${k}-fair-val`), r.fair_score * 100, { decimals: 1, suffix: "%", duration: 600 });
      $(`#cf-${k}-base-bar`).style.width = `${r.base_prob * 100}%`;
      $(`#cf-${k}-fair-bar`).style.width = `${r.fair_score * 100}%`;
      $(`#cf-${k}-base-dec`).innerHTML = decisionChip(r.base_decision);
      $(`#cf-${k}-fair-dec`).innerHTML = decisionChip(r.fair_decision);
      $(`#cf-${k}-meta`).textContent = `Relationship: ${r.relationship}`;
      const isSel = k === sel;
      $(`#cf-${k}`).classList.toggle("ring-glow", isSel);
      $(`#cf-${k}-tag`).innerHTML = isSel ? `<span class="badge badge-info !text-[9.5px]"><span class="dot"></span>Submitted profile</span>` : `<span class="badge !text-[9.5px] text-slate-400 border-white/10">Counterfactual</span>`;
    });

    renderVerdict(cf, res);
    updateCfChart(cf);
    renderDrivers(res.drivers);
    icons();
  }

  function renderVerdict(cf) {
    const v = cf.verdict;
    const tone = {
      PARITY_RESTORED: { icon: "shield-check", color: "#10B981", glow: "rgba(16,185,129,.18)" },
      CONSISTENT: { icon: "badge-check", color: "#818CF8", glow: "rgba(99,102,241,.16)" },
      THRESHOLD_EFFECT: { icon: "split", color: "#F59E0B", glow: "rgba(245,158,11,.16)" },
    }[v.code];
    const badges = [];
    if (cf.baseline_flip) {
      badges.push(`<span class="badge badge-bias"><span class="dot"></span>Bias Detected</span>`);
      badges.push(`<span class="badge badge-flip"><i data-lucide="repeat" class="h-3 w-3"></i>Decision Flipped</span>`);
    }
    if (v.code === "PARITY_RESTORED") badges.push(`<span class="badge badge-ok"><i data-lucide="sparkles" class="h-3 w-3"></i>Parity Restored</span>`);
    if (v.code === "CONSISTENT") badges.push(`<span class="badge badge-ok"><i data-lucide="circle-check" class="h-3 w-3"></i>Fairness Verified</span>`);
    if (v.code === "THRESHOLD_EFFECT") badges.push(`<span class="badge badge-flip"><i data-lucide="split" class="h-3 w-3"></i>Group-Threshold Effect</span>`);

    const gapCls = Math.abs(cf.baseline_gap_pp) >= 10 ? "text-rose-300" : Math.abs(cf.baseline_gap_pp) >= 3 ? "text-amber-300" : "text-slate-200";
    const el = $("#verdict");
    el.style.background = `linear-gradient(110deg, ${tone.glow}, rgba(255,255,255,.02) 55%)`;
    el.style.borderColor = `${tone.color}55`;
    el.innerHTML = `
      <div class="flex flex-wrap items-center gap-5">
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style="background:${tone.color}22;border:1px solid ${tone.color}66"><i data-lucide="${tone.icon}" class="h-6 w-6" style="color:${tone.color}"></i></div>
        <div class="min-w-[260px] flex-1">
          <div class="flex flex-wrap items-center gap-2 mb-1.5">${badges.join("")}</div>
          <div class="text-[16px] font-bold text-white">${v.label}</div>
          <div class="text-[12.5px] text-slate-400">${v.detail}</div>
        </div>
        <div class="grid grid-cols-3 gap-5 text-right">
          <div><div class="label-xs">Baseline gap</div><div class="mono text-[22px] font-semibold ${gapCls}">${cf.baseline_gap_pp >= 0 ? "+" : ""}${cf.baseline_gap_pp.toFixed(1)}<span class="text-[12px] text-slate-500"> pp</span></div></div>
          <div><div class="label-xs">Baseline</div><div class="text-[13px] font-bold mt-1.5 ${cf.baseline_flip ? "text-rose-300" : "text-emerald-300"}">${cf.baseline_flip ? "Unequal" : "Equal"}</div></div>
          <div><div class="label-xs">Fair model</div><div class="text-[13px] font-bold mt-1.5 ${cf.fair_flip ? "text-amber-300" : "text-emerald-300"}">${cf.fair_flip ? "Unequal" : "Equal"}</div></div>
        </div>
      </div>`;
  }

  function initCfChart() {
    makeChart("cf-chart", {
      type: "bar",
      data: {
        labels: ["Baseline XGBoost", "Fair Model (Equalized Odds)"],
        datasets: [
          { label: "Male", data: [0, 0], backgroundColor: gradient("rgba(79,70,229,.55)", C.indigoSoft), borderRadius: 8, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.7 },
          { label: "Female", data: [0, 0], backgroundColor: gradient("rgba(8,145,178,.55)", C.cyanSoft), borderRadius: 8, borderSkipped: false, barPercentage: 0.62, categoryPercentage: 0.7 },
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
          refLine: { value: 50, label: "DECISION THRESHOLD 50%", color: "rgba(251,191,36,.75)" },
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
      return `
        <div class="group">
          <div class="flex items-center justify-between text-[11.5px] mb-1">
            <span class="truncate text-slate-300"><span class="font-semibold text-white">${d.label}</span> <span class="text-slate-500">= ${d.value}</span></span>
            <span class="mono font-semibold ${pos ? "text-emerald-300" : "text-rose-300"}">${pos ? "+" : ""}${d.shap.toFixed(3)}</span>
          </div>
          <div class="relative h-[7px] rounded-full bg-white/[.05]">
            <div class="absolute top-[-3px] bottom-[-3px] left-1/2 w-px bg-white/20"></div>
            <div class="absolute top-0 h-full rounded-full transition-all duration-500" style="background:${col};box-shadow:0 0 10px ${col}66;${pos ? `left:50%;width:${w}%` : `right:50%;width:${w}%`}"></div>
          </div>
        </div>`;
    }).join("") + `<div class="flex justify-between text-[10px] text-slate-600 pt-1"><span>← pushes toward ≤ $50K</span><span>pushes toward &gt; $50K →</span></div>`;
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
      { label: "Raw Records", value: summaryValue("Raw Records"), icon: "database" },
      { label: "Cleaned Records", value: summaryValue("Cleaned Records"), icon: "sparkles", sub: `${summaryValue("Rows Dropped")} dropped` },
      { label: "Train / Test", value: `${summaryValue("Training Set")} / ${summaryValue("Test Set")}`, icon: "split", sub: "80 / 20 stratified" },
      { label: "> $50K Rate", value: `${d.overall_rate.toFixed(2)}%`, icon: "percent", sub: "overall base rate" },
      { label: "Class Imbalance", value: `${ratio.toFixed(2)} : 1`, icon: "scale", sub: `${fmtInt(d.class_balance.low)} vs ${fmtInt(d.class_balance.high)}` },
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

    makeChart("sex-chart", {
      type: "bar",
      data: {
        labels: d.by_sex.map((r) => `${r.group} (n=${fmtInt(r.count)})`),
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
          refLine: { value: avg, label: `AVG ${avg.toFixed(2)}%`, color: "rgba(251,191,36,.75)" },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.toFixed(2)}% earn > $50K` } },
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
          refLine: { value: avg, axis: "x", label: `AVG ${avg.toFixed(1)}%`, color: "rgba(251,191,36,.75)" },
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
          refLine: { value: avg, label: `AVG ${avg.toFixed(1)}%`, color: "rgba(251,191,36,.75)" },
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
      <thead><tr><th>Model</th>${metrics.map((m) => `<th class="!text-right">${m}</th>`).join("")}</tr></thead>
      <tbody>${models.map((r, i) => `
        <tr>
          <td><div class="flex items-center gap-2.5">
            <span class="mono flex h-6 w-6 items-center justify-center rounded-md border hairline text-[11px] ${i === 0 ? "text-amber-300 border-amber-400/40" : "text-slate-400"}">${i + 1}</span>
            <span class="font-semibold text-white">${r.Model}</span>${i === 0 ? `<span class="badge badge-ok !text-[9px] !py-0.5">Deployed</span>` : ""}
          </div></td>
          ${metrics.map((m) => `<td class="mono !text-right ${r[m] === best[m] ? "text-emerald-300 font-semibold" : "text-slate-300"}">${r[m].toFixed(4)}</td>`).join("")}
        </tr>`).join("")}</tbody>`;

    const palette = { XGBoost: [C.indigo, C.indigoSoft], "Random Forest": ["#0E7490", C.cyanSoft], "Logistic Regression": ["#475569", "#94A3B8"] };
    makeChart("model-chart", {
      type: "bar",
      data: {
        labels: metrics,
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
          tooltip: { callbacks: { label: (c) => ` Mean |SHAP| ${c.raw.toFixed(4)} · ${shapKind(shap[c.dataIndex].Feature)}` } },
        },
      },
    });

    const all = state.ov.shap;
    const rank = (f) => all.findIndex((r) => r.Feature === f) + 1;
    const val = (f) => (all.find((r) => r.Feature === f) || {}).Mean_Abs_SHAP || 0;
    const insights = [
      { tone: C.amber, icon: "crown", title: "#1 driver is a gender proxy", big: val("Marital Status: Married-civ-spouse").toFixed(4),
        body: "Marital Status: Married-civ-spouse outranks age, capital gain and education — in 1994 census data it co-varies strongly with male household heads." },
      { tone: C.rose, icon: "user-round-x", title: `Sex: Female ranks #${rank("Sex: Female")}`, big: val("Sex: Female").toFixed(4),
        body: "The protected attribute itself systematically lowers predicted log-odds for women, all else equal." },
      { tone: C.cyan, icon: "eye-off", title: "Fairness-through-unawareness fails", big: `#${rank("Relationship: Husband")} · #${rank("Relationship: Wife")}`,
        body: "Relationship: Husband / Wife encode gender explicitly — dropping the Sex column alone would not remove the bias." },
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
          { label: "Equalized Odds Diff. (EO)", from: b.EOD, to: eo.EOD, delta: `${relChange(b.EOD, eo.EOD).toFixed(1)}%`, tone: "#10B981", icon: "shield-check" },
          { label: "Demographic Parity Diff. (EO)", from: b.DPD, to: eo.DPD, delta: `${relChange(b.DPD, eo.DPD).toFixed(1)}%`, tone: C.cyan, icon: "users" },
          { label: "Accuracy (EO)", from: b.Accuracy, to: eo.Accuracy, delta: `${((eo.Accuracy - b.Accuracy) * 100).toFixed(2)} pp`, tone: "#F59E0B", icon: "gauge", isPct: true },
        ]
      : [
          { label: "White–Black TPR Gap (EO)", from: k.wb_tpr_gap_before, to: k.wb_tpr_gap_after, delta: `${relChange(k.wb_tpr_gap_before, k.wb_tpr_gap_after).toFixed(1)}%`, tone: "#10B981", icon: "git-compare", unit: " pp" },
          { label: "Demographic Parity Diff. (DP)", from: b.DPD, to: dp.DPD, delta: `${relChange(b.DPD, dp.DPD).toFixed(1)}%`, tone: C.cyan, icon: "users" },
          { label: "Equalized Odds Diff. (DP)", from: b.EOD, to: dp.EOD, delta: `${relChange(b.EOD, dp.EOD).toFixed(1)}% · ${((dp.Accuracy - b.Accuracy) * 100).toFixed(2)} pp acc.`, tone: C.violet, icon: "shield-check" },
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
        labels: ["Demographic Parity Difference", "Equalized Odds Difference"],
        datasets: STAGES.map((s) => {
          const r = stageRow(attr, s);
          return { label: STAGE_SHORT[s], data: [r.DPD, r.EOD], backgroundColor: STAGE_COLOR[s], borderRadius: 7, borderSkipped: false, barPercentage: 0.78, categoryPercentage: 0.66 };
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
          return {
            label: STAGE_SHORT[s],
            data: [{ x: r.EOD, y: r.Accuracy * 100, label: STAGE_SHORT[s], sub: `EOD ${r.EOD.toFixed(4)} · ${(r.Accuracy * 100).toFixed(2)}%`, align: align[s] }],
            backgroundColor: STAGE_COLOR[s], borderColor: "#fff", borderWidth: 2, pointRadius: 9, pointHoverRadius: 12,
          };
        }),
      },
      options: {
        layout: { padding: { left: 10, right: 20, top: 10 } },
        scales: {
          x: { min: 0, max: attr === "Sex" ? 0.4 : 0.6, title: { display: true, text: "Equalized Odds Difference  (← fairer)", color: "#94A3B8" } },
          y: { min: 84, max: 87.5, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: "Accuracy", color: "#94A3B8" } },
        },
        plugins: {
          legend: { display: false }, pointLabels: { enabled: true },
          tooltip: { callbacks: { label: (c) => ` ${c.raw.label}: EOD ${c.raw.x.toFixed(4)}, Acc ${c.raw.y.toFixed(2)}%` } },
        },
      },
    });

    // Subgroup TPR
    const key = attr.toLowerCase();
    const before = state.ov.fairness.subgroups[`${key}_before`];
    const after = state.ov.fairness.subgroups[`${key}_after`];
    const afterMap = Object.fromEntries(after.map((r) => [r[attr], r]));
    $("#subgroup-badge").textContent = `${attr} · ${before.length} groups`;
    makeChart("tpr-chart", {
      type: "bar",
      data: {
        labels: before.map((r) => r[attr]),
        datasets: [
          { label: "Baseline TPR", data: before.map((r) => r.TPR * 100), backgroundColor: "rgba(100,116,139,.75)", borderRadius: 6, borderSkipped: false, barPercentage: 0.8, categoryPercentage: 0.62 },
          { label: "Equalized Odds TPR", data: before.map((r) => afterMap[r[attr]].TPR * 100), backgroundColor: gradient("rgba(8,145,178,.6)", C.emerald), borderRadius: 6, borderSkipped: false, barPercentage: 0.8, categoryPercentage: 0.62 },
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
      <thead><tr><th>${attr}</th><th class="!text-right">n</th><th class="!text-right">Selection rate</th><th class="!text-right">TPR</th><th class="!text-right">FPR</th></tr></thead>
      <tbody>${before.map((r) => {
        const a = afterMap[r[attr]];
        const small = r.Count < 100;
        return `<tr>
          <td><span class="font-semibold text-white">${r[attr]}</span>${small ? ` <span class="badge badge-flip !text-[9px] !py-0.5 ml-1" title="Small test cohort — high threshold variance">small n</span>` : ""}</td>
          <td class="mono !text-right text-slate-300">${fmtInt(r.Count)}</td>
          <td class="mono !text-right">${arrow(r["Selection Rate"], a["Selection Rate"], 1, 100, "%")}</td>
          <td class="mono !text-right">${arrow(r.TPR, a.TPR, 1, 100, "%")}</td>
          <td class="mono !text-right">${arrow(r.FPR, a.FPR, 1, 100, "%")}</td>
        </tr>`;
      }).join("")}</tbody>`;

    // Context card
    $("#sample-warning").innerHTML = attr === "Sex"
      ? `<div class="flex items-center gap-2.5 mb-3"><div class="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 border border-violet-400/40"><i data-lucide="infinity" class="h-4 w-4 text-violet-300"></i></div><div class="text-[13.5px] font-bold text-white">Fairness impossibility, observed</div></div>
         <p class="text-[12.5px] leading-relaxed text-slate-400">Forcing <b class="text-slate-200">Demographic Parity</b> drives DPD to <span class="mono text-violet-300">${dp.DPD.toFixed(4)}</span> but pushes EOD up to <span class="mono text-rose-300">${dp.EOD.toFixed(4)}</span>. When base rates differ (31.25% vs 11.36%), equal selection rates and equal error rates cannot both hold. This is the Chouldechova / Kleinberg trade-off.</p>`
      : `<div class="flex items-center gap-2.5 mb-3"><div class="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-400/40"><i data-lucide="triangle-alert" class="h-4 w-4 text-amber-300"></i></div><div class="text-[13.5px] font-bold text-white">Small-sample cohort variance</div></div>
         <p class="text-[12.5px] leading-relaxed text-slate-400">Under Equalized Odds the worst-case 5-group EOD rises <span class="mono text-rose-300">${b.EOD.toFixed(4)} → ${eo.EOD.toFixed(4)}</span>. That rise comes from thresholds overfitting the tiny cohorts <b class="text-slate-200">Other (n=80)</b> and <b class="text-slate-200">Amer-Indian-Eskimo (n=90)</b>. Production audits should report bootstrapped confidence intervals for those groups.</p>`;
    icons();
  }

  function renderThresholds() {
    const th = state.ov.fairness.thresholds;
    if (!th.length) { $("#threshold-cards").innerHTML = `<p class="text-[12px] text-slate-500">Threshold details unavailable.</p>`; return; }
    $("#threshold-cards").innerHTML = th.map((t) => {
      const col = t.group === "Female" ? C.rose : C.indigoSoft;
      return `
        <div class="rounded-xl border hairline bg-white/[.02] p-3.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[13px] font-bold text-white flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${col}"></span>${t.group}</span>
            <span class="mono text-[18px] font-semibold" style="color:${col}">≈ ${t.effective_threshold.toFixed(3)}</span>
          </div>
          <div class="bar-track !h-[6px]"><div class="bar-fill" style="width:${t.effective_threshold * 100}%;background:${col}"></div><div class="bar-threshold" style="left:50%"></div></div>
          <div class="mt-2 text-[11px] text-slate-500 mono">thresholds ${t.operations.map((o) => `${o.threshold.toFixed(3)}·p=${o.p.toFixed(2)}`).join(" | ")}${t.p_ignore > 0 ? ` · randomised ${(t.p_ignore * 100).toFixed(1)}%` : ""}</div>
        </div>`;
    }).join("") + `<p class="text-[11.5px] leading-relaxed text-slate-500">To equalize TPR and FPR across sex, the optimizer accepts women at a much lower score than men (vs. the default 0.50). This shows how strongly the baseline under-scores qualified women.</p>`;
  }

  function renderFairTable() {
    const rows = state.ov.fairness.comparison;
    $("#fair-table").innerHTML = `
      <thead><tr><th>Attribute</th><th>Stage</th><th class="!text-right">Accuracy</th><th class="!text-right">F1</th><th class="!text-right">DPD</th><th class="!text-right">EOD</th><th class="!text-right">Δ Accuracy</th></tr></thead>
      <tbody>${rows.map((r) => `
        <tr>
          <td class="font-semibold text-white">${r["Sensitive Attribute"]}</td>
          <td><span class="inline-flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${STAGE_COLOR[r["Model Stage"]]}"></span>${r["Model Stage"]}</span></td>
          <td class="mono !text-right">${r.Accuracy.toFixed(4)}</td>
          <td class="mono !text-right">${r["F1-Score"].toFixed(4)}</td>
          <td class="mono !text-right">${r.DPD.toFixed(4)}</td>
          <td class="mono !text-right">${r.EOD.toFixed(4)}</td>
          <td class="mono !text-right ${r["Accuracy Delta"] < 0 ? "text-amber-300" : "text-slate-400"}">${r["Accuracy Delta"] === 0 ? "—" : (r["Accuracy Delta"] * 100).toFixed(2) + " pp"}</td>
        </tr>`).join("")}</tbody>`;
  }

  VIEW_INIT.fairness = () => {
    $$("#attr-toggle button").forEach((b) => b.addEventListener("click", () => {
      state.attr = b.dataset.attr;
      $$("#attr-toggle button").forEach((x) => x.classList.toggle("on", x === b));
      renderFairness();
    }));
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
    root.innerHTML = figs.map((f, i) => `
      <button class="fig-tile glass card-hover overflow-hidden text-left" data-i="${i}">
        <div class="aspect-[16/10] overflow-hidden bg-white m-2 mb-0 rounded-xl"><img src="/figures/${f.file}" alt="${f.title}" loading="lazy" class="h-full w-full object-contain p-2" /></div>
        <div class="flex items-center justify-between p-4">
          <div><div class="label-xs">${f.id.toUpperCase()}</div><div class="text-[13.5px] font-bold text-white mt-0.5">${f.title}</div></div>
          <span class="flex h-8 w-8 items-center justify-center rounded-lg border hairline text-slate-300"><i data-lucide="expand" class="h-4 w-4"></i></span>
        </div>
      </button>`).join("");
    $$(".fig-tile", root).forEach((t) => t.addEventListener("click", () => openLightbox(figs, +t.dataset.i)));
    icons();
  }

  function openLightbox(group, index) {
    state.lb = { group, index };
    showLightboxFigure();
    $("#lightbox").classList.remove("hidden-lb");
  }
  function showLightboxFigure() {
    const f = state.lb.group[state.lb.index];
    $("#lb-img").src = `/figures/${f.file}`;
    $("#lb-img").alt = f.title;
    $("#lb-title").textContent = f.title;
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
  // Boot
  // ---------------------------------------------------------------------------
  async function boot() {
    setupCharts();
    bindChrome();
    bindLightbox();
    icons();
    try {
      state.ov = await api("/api/overview");
    } catch (err) {
      $("#boot-msg").textContent = "Inference engine unreachable — is `python server.py` running?";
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
    setView(VIEW_TITLES[initial] ? initial : "overview", false);
    await simulate();

    const bootEl = $("#boot");
    bootEl.style.opacity = "0";
    setTimeout(() => bootEl.remove(), 500);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
