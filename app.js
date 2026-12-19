const FALLBACK_FLOW = {
  eval: {
    title: "eval · Compile & Lint Against CoW State",
    body: "Compiles source against copy-on-write state, runs deterministic zero-ML structural checks, and optionally emits an inline CPU PNG proof grid."
  },
  inspect: {
    title: "inspect · Lazy Docs, Bounds & Diagnostics",
    body: "Reads Frame-tree metrics, lint diagnostics, semantic anchors, or lazy topic reference docs (inspect(topic=\"recipes\")) without mutating state."
  },
  tx: {
    title: "tx · Checkpoints, Undo & Version Locks",
    body: "Manages checkpoint, rollback, undo, reset, and immutable version finalization. With strict=true (default), invalid edits never persist."
  },
  export: {
    title: "export · Deterministic Artifact + Sidecar",
    body: "Atomically writes verified deliverables (.pdf, .svg, .png, .wav, .step) alongside <artifact>.sculta-meta.json (schema_version \"1.0\")."
  },
  rollback: {
    title: "Atomic Rollback · Exit Codes 1 & 3",
    body: "Syntax/kernel failures (exit 1) and strict lint violations (exit 3) restore the previous copy-on-write snapshot in milliseconds with zero partial writes."
  },
  oracle: {
    title: "External Oracle · Zero Self-Grading",
    body: "Gate benchmarks verify outputs independently with external tools (Poppler pdftotext + pixel contrast, usvg, kicad-cli, headless WebGL) — never the tool's own linter."
  }
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function externalArrowSvg() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M5 11L11 5M6.5 5H11V9.5");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linecap", "square");
  svg.appendChild(path);
  return svg;
}

function fmt(n, digits = 1) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

function fmtInt(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return Math.round(Number(n)).toLocaleString("en-US");
}

function stampClass(state) {
  if (state === "done" || state === "pass") return "stamp stamp-done";
  if (state === "iterate") return "stamp stamp-iterate";
  if (state === "active") return "stamp stamp-active";
  if (state === "queued") return "stamp stamp-queued";
  return "stamp stamp-planned";
}

function shortWaveStatus(stage) {
  if (stage.state === "done") return "Complete";
  if (stage.state === "iterate") return "Iterate";
  if (stage.state === "active") return "Canary";
  if (stage.state === "queued") return "Queued";
  return "Specified";
}

function buildBarPlate(title, sub, rows, maxVal, footerNote, maxLabel) {
  const wrap = el("div", { class: "bench-plate" });
  wrap.appendChild(
    el("div", { class: "plate-head" }, [
      el("h3", { class: "plate-title", text: title }),
      el("span", { class: "plate-sub", text: sub })
    ])
  );
  const safeMax = maxVal > 0 ? maxVal : 1;
  for (const r of rows) {
    const pct = Math.max(0, Math.min(100, (r.value / safeMax) * 100));
    const fillAttrs = {
      class: `bar-fill ${r.tone || ""}`.trim(),
      style: `width: ${pct.toFixed(2)}%;${pct > 0 && pct < 1.2 ? " min-width: 3px;" : ""}`
    };
    wrap.appendChild(
      el("div", { class: "bar-row" }, [
        el("div", { class: "bar-meta" }, [
          el("span", { text: r.label }),
          el("span", { class: "bar-val", text: r.display })
        ]),
        el("div", { class: "bar-track", "aria-hidden": "true" }, [el("div", fillAttrs)])
      ])
    );
  }
  if (maxLabel) {
    wrap.appendChild(
      el("div", { class: "extent-rail", "aria-hidden": "true" }, [
        el("span", { text: "0" }),
        el("span", { text: maxLabel })
      ])
    );
  }
  if (footerNote) {
    wrap.appendChild(el("p", { class: "axis-note", text: footerNote }));
  }
  return wrap;
}

function initFlowChart(protocol) {
  const flowCopy = { ...FALLBACK_FLOW };
  if (protocol && Array.isArray(protocol.verbs)) {
    const map = {
      eval: "eval · Compile & Lint Against CoW State",
      inspect: "inspect · Lazy Docs, Bounds & Diagnostics",
      tx: "tx · Checkpoints, Undo & Version Locks",
      export: "export · Deterministic Artifact + Sidecar"
    };
    for (const v of protocol.verbs) {
      if (map[v.name]) {
        flowCopy[v.name] = { title: map[v.name], body: v.role };
      }
    }
  }

  const edgeByStep = {
    eval: "edge-eval-inspect",
    inspect: "edge-inspect-tx",
    tx: "edge-tx-export",
    export: "edge-tx-export",
    rollback: "edge-rollback",
    oracle: "edge-tx-export"
  };

  const titleEl = document.getElementById("flow-readout-title");
  const bodyEl = document.getElementById("flow-readout-body");
  const nodes = Array.from(document.querySelectorAll(".svg-node[data-step]"));
  const btns = Array.from(document.querySelectorAll(".flow-btn[data-step]"));
  const edgeIds = ["edge-eval-inspect", "edge-inspect-tx", "edge-tx-export", "edge-rollback"];

  function selectStep(step) {
    const info = flowCopy[step] || flowCopy.eval;
    if (titleEl) titleEl.textContent = info.title;
    if (bodyEl) bodyEl.textContent = info.body;

    nodes.forEach((n) => n.classList.toggle("is-selected", n.dataset.step === step));
    btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.step === step ? "true" : "false"));

    const activeEdge = edgeByStep[step];
    edgeIds.forEach((id) => {
      const edge = document.getElementById(id);
      if (edge) edge.classList.toggle("svg-edge-active", id === activeEdge);
    });
  }

  nodes.forEach((n) => {
    n.addEventListener("click", () => selectStep(n.dataset.step));
    n.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectStep(n.dataset.step);
      }
    });
  });
  btns.forEach((b) => b.addEventListener("click", () => selectStep(b.dataset.step)));
  selectStep("eval");
}

function syncScrollableTables() {
  document.querySelectorAll(".table-scroll").forEach((wrap) => {
    const canScrollRight =
      wrap.scrollWidth > wrap.clientWidth + 2 &&
      wrap.scrollLeft + wrap.clientWidth < wrap.scrollWidth - 2;
    wrap.classList.toggle("is-scrollable-right", canScrollRight);
  });
}

function initScrollFadeListeners() {
  document.querySelectorAll(".table-scroll").forEach((wrap) => {
    if (wrap.dataset.scrollBound === "1") return;
    wrap.dataset.scrollBound = "1";
    wrap.addEventListener("scroll", syncScrollableTables, { passive: true });
  });
  window.addEventListener("resize", syncScrollableTables, { passive: true });
}

function initTabs() {
  const tabs = Array.from(document.querySelectorAll(".tab-btn[role='tab']"));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));

  function activate(index) {
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      if (panels[i]) panels[i].hidden = !on;
    });
    syncScrollableTables();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => activate(idx));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = (idx + 1) % tabs.length;
        activate(next);
        tabs[next].focus();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = (idx - 1 + tabs.length) % tabs.length;
        activate(prev);
        tabs[prev].focus();
      }
    });
  });
  activate(0);
}

function hydrateHeroAndOpening(data) {
  const sys = data.benchmarks.gate1_systems.summary;
  const anc = data.benchmarks.original_sculta_vs_blender;
  const live = data.benchmarks.gate1_live_panel_v1_0;
  const scDoc = sys.sculta_doc;
  const chrome = sys.chrome_html_pdf;
  const pptx = sys.python_pptx;

  const setKpi = (key, value) => {
    const node = document.querySelector(`[data-kpi="${key}"]`);
    if (node) node.textContent = value;
  };
  setKpi("doc-speedup", `${fmt(sys.ratios.warm_speedup_vs_chrome_pdf_plus_png, 1)}×`);
  setKpi("anchor-speedup", `${fmt(anc.cold_eval_ms.ratio, 1)}×`);
  setKpi("live-pass", `${fmt(live.tools["sculta-doc"].pass_rate_pct, 2)}%`);
  setKpi("mcp-tokens", `${sys.mcp_schema_tokens} tok`);

  const metric = document.getElementById("schematic-metric");
  if (metric) metric.textContent = `${fmt(scDoc.warm_p50_ms, 2)} ms warm MCP p50`;

  const latencyHost = document.getElementById("opening-latency-bars");
  if (latencyHost) {
    latencyHost.textContent = "";
    const maxMs = chrome.pdf_plus_png_p50_ms;
    const rows = [
      { label: "Sculta-Doc (MCP PDF + PNG)", value: scDoc.warm_p50_ms, display: `${fmt(scDoc.warm_p50_ms, 2)} ms · ${scDoc.oracle_passed}/${sys.tasks_total}`, tone: "pass" },
      { label: "python-pptx (no render)", value: pptx.p50_ms, display: `${fmt(pptx.p50_ms, 2)} ms · ${pptx.oracle_passed}/${sys.tasks_total}`, tone: "muted" },
      { label: "Chrome (PDF only)", value: chrome.pdf_p50_ms, display: `${fmt(chrome.pdf_p50_ms, 2)} ms · ${chrome.oracle_passed}/${sys.tasks_total}`, tone: "muted" },
      { label: "Chrome (PDF + PNG proof)", value: chrome.pdf_plus_png_p50_ms, display: `${fmt(chrome.pdf_plus_png_p50_ms, 2)} ms · ${chrome.oracle_passed}/${sys.tasks_total}`, tone: "" }
    ];
    for (const r of rows) {
      const pct = Math.max(0, Math.min(100, (r.value / maxMs) * 100));
      latencyHost.appendChild(
        el("div", { class: "bar-row" }, [
          el("div", { class: "bar-meta" }, [
            el("span", { text: r.label }),
            el("span", { class: "bar-val", text: r.display })
          ]),
          el("div", { class: "bar-track", "aria-hidden": "true" }, [
            el("div", {
              class: `bar-fill ${r.tone}`.trim(),
              style: `width:${pct.toFixed(2)}%;${pct < 1.2 ? " min-width:3px;" : ""}`
            })
          ])
        ])
      );
    }
  }

  const latNote = document.getElementById("opening-latency-note");
  if (latNote) {
    latNote.textContent = `Zero-based linear scale (0–${fmt(chrome.pdf_plus_png_p50_ms, 2)} ms warm p50). Cold: ${fmt(scDoc.cold_p50_ms, 2)} ms; RSS: ${fmt(scDoc.median_peak_rss_mb, 2)} vs ${fmt(chrome.median_peak_rss_mb, 2)} MB. Source: gate1_doc_20_report.json (Stage 1.5).`;
  }

  const tbOracle = document.getElementById("tb-oracle");
  if (tbOracle) tbOracle.textContent = `${scDoc.oracle_passed} / ${sys.tasks_total}`;
  const tbMcp = document.getElementById("tb-mcp");
  if (tbMcp) tbMcp.textContent = `${sys.mcp_schema_tokens} TOK`;
  const tbUpdated = document.getElementById("tb-updated");
  if (tbUpdated) tbUpdated.textContent = `SHEET 01 · ${(data.generated_at || "").slice(0, 10)}`;
  const syncTs = document.getElementById("footer-sync-ts");
  if (syncTs) syncTs.textContent = `SYNC: ${data.generated_at}`;

  const openingWaves = document.getElementById("opening-waves-tbody");
  if (openingWaves && Array.isArray(data.stages)) {
    openingWaves.textContent = "";
    const v15StatusFlag = data.benchmarks.gate1_live_panel_v1_5_status;
    const s15Focus = v15StatusFlag === "complete"
      ? "v1.5 72-run panel complete"
      : (v15StatusFlag === "canary_complete" ? "smoke-3 canary scored" : "craft, recipes & smoke-3 run");
    const shortFocus = {
      "stage-0": "sculta-core & oracles",
      "stage-1": `v1.0 systems PASS · blind ${fmt(live.tools["sculta-doc"].mean_blind_score, 2)}/5`,
      "stage-1-5": s15Focus,
      "stage-2": "sculta-2d & 5 domain packs",
      "stage-3": "7 verticals + Sculta-Stage"
    };
    for (const st of data.stages) {
      openingWaves.appendChild(
        el("tr", {}, [
          el("td", {}, [el("a", { href: "#waves", text: st.label })]),
          el("td", {}, [el("span", { class: stampClass(st.state), text: shortWaveStatus(st) })]),
          el("td", { text: shortFocus[st.id] || st.title })
        ])
      );
    }
  }
}

function hydrateSystemsTab(data) {
  const sysObj = data.benchmarks.gate1_systems;
  const sys = sysObj.summary;
  const s = sys.sculta_doc;
  const c = sys.chrome_html_pdf;
  const p = sys.python_pptx;

  const plates = document.getElementById("systems-plates");
  if (plates) {
    plates.textContent = "";
    plates.appendChild(
      buildBarPlate(
        "Median Latency (p50, ms)",
        `n = ${sys.tasks_total} · lower is faster`,
        [
          { label: "Sculta-Doc warm MCP", value: s.warm_p50_ms, display: `${fmt(s.warm_p50_ms, 2)} ms`, tone: "pass" },
          { label: "Sculta-Doc cold CLI", value: s.cold_p50_ms, display: `${fmt(s.cold_p50_ms, 2)} ms`, tone: "active" },
          { label: "python-pptx (no render)", value: p.p50_ms, display: `${fmt(p.p50_ms, 2)} ms`, tone: "muted" },
          { label: "Chrome PDF only", value: c.pdf_p50_ms, display: `${fmt(c.pdf_p50_ms, 2)} ms`, tone: "muted" },
          { label: "Chrome PDF + PNG proof", value: c.pdf_plus_png_p50_ms, display: `${fmt(c.pdf_plus_png_p50_ms, 2)} ms` }
        ],
        c.pdf_plus_png_p50_ms,
        `${fmt(sys.ratios.warm_speedup_vs_chrome_pdf_plus_png, 2)}× faster than Chrome PDF+PNG; ${fmt(sys.ratios.warm_speedup_vs_python_pptx, 2)}× vs python-pptx. Source: gate1_doc_20_report.json.`,
        `${fmt(c.pdf_plus_png_p50_ms, 2)} ms`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Mean Source Size (tokens)",
        `n = ${sys.tasks_total} · lower is smaller`,
        [
          { label: "Sculta-Doc (@sculta/doc)", value: s.mean_source_tokens, display: `${fmt(s.mean_source_tokens, 1)} tok`, tone: "pass" },
          { label: "Chrome HTML + CSS", value: c.mean_source_tokens, display: `${fmt(c.mean_source_tokens, 1)} tok`, tone: "muted" },
          { label: "python-pptx script", value: p.mean_source_tokens, display: `${fmt(p.mean_source_tokens, 1)} tok` }
        ],
        p.mean_source_tokens,
        `${fmt(sys.ratios.html_to_sculta_source_token_ratio, 2)}× smaller than HTML/CSS; ${fmt(sys.ratios.pptx_to_sculta_source_token_ratio, 2)}× vs python-pptx. Source: gate1_doc_20_report.json.`,
        `${fmt(p.mean_source_tokens, 1)} tok`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Median Peak Memory (RSS, MB)",
        `n = ${sys.tasks_total} · lower is leaner`,
        [
          { label: "Sculta-Doc", value: s.median_peak_rss_mb, display: `${fmt(s.median_peak_rss_mb, 2)} MB`, tone: "pass" },
          { label: "python-pptx", value: p.median_peak_rss_mb, display: `${fmt(p.median_peak_rss_mb, 2)} MB`, tone: "muted" },
          { label: "Chrome headless", value: c.median_peak_rss_mb, display: `${fmt(c.median_peak_rss_mb, 2)} MB` }
        ],
        c.median_peak_rss_mb,
        `Max RSS: Sculta-Doc ${fmt(s.max_peak_rss_mb, 1)} MB vs Chrome ${fmt(c.max_peak_rss_mb, 1)} MB. Source: gate1_doc_20_report.json.`,
        `${fmt(c.median_peak_rss_mb, 2)} MB`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Runtime Disk Footprint (MB)",
        "binary / browser install",
        [
          { label: "python-pptx package*", value: p.disk_mb, display: `${fmt(p.disk_mb, 2)} MB`, tone: "muted" },
          { label: "Sculta-Doc release binary", value: s.disk_mb, display: `${fmt(s.disk_mb, 2)} MB`, tone: "pass" },
          { label: "Google Chrome binary", value: c.disk_mb, display: `${fmt(c.disk_mb, 2)} MB` }
        ],
        c.disk_mb,
        "*Python env included; Sculta-Doc bundles Typst, fonts, and rasterizer. Source: gate1_doc_20_report.json.",
        `${fmt(c.disk_mb, 2)} MB`
      )
    );
  }

  const tbody = document.getElementById("systems-cat-tbody");
  if (tbody && Array.isArray(sysObj.per_category)) {
    tbody.textContent = "";
    for (const cat of sysObj.per_category) {
      const ratio = cat.sculta_warm_med_ms > 0 ? cat.chrome_pdf_png_med_ms / cat.sculta_warm_med_ms : 0;
      tbody.appendChild(
        el("tr", {}, [
          el("td", { text: cat.category }),
          el("td", { class: "num", text: String(cat.tasks) }),
          el("td", { class: "num", text: `${fmt(cat.sculta_warm_med_ms, 2)} ms` }),
          el("td", { class: "num", text: `${fmt(cat.chrome_pdf_png_med_ms, 2)} ms` }),
          el("td", { class: "num", text: `${fmt(ratio, 1)}×` }),
          el("td", { class: "num", text: `${cat.sculta_oracle_passed}/${cat.tasks} · ${cat.chrome_oracle_passed}/${cat.tasks} · ${cat.pptx_oracle_passed}/${cat.tasks}` })
        ])
      );
    }
  }

  const env = sysObj.environment;
  const envNote = document.getElementById("systems-env-note");
  if (envNote && env) {
    envNote.textContent = `Measured on ${env.system} ${env.machine} · Python ${env.python} · ${env.warm_runs_per_task} warm runs and ${env.baseline_runs_per_task} baseline runs per task. Standalone sculta-doc bench: ${fmt(sysObj.sculta_doc_bench.warm_p50_ms, 2)} ms p50 (${sysObj.sculta_doc_bench.internal_passed}/${sysObj.sculta_doc_bench.tasks_total} clean).`;
  }
}

function hydrateLivePanelTab(data) {
  const live = data.benchmarks.gate1_live_panel_v1_0;
  const sc = live.tools["sculta-doc"];
  const ch = live.tools["chrome-html"];
  const px = live.tools["python-pptx"];

  const canaryStamp = document.getElementById("v15-canary-stamp");
  const canarySlot = document.getElementById("v15-canary-slot");
  if (canarySlot) {
    canarySlot.textContent = "";
    const v15 = data.benchmarks.gate1_live_panel_v1_5 || data.benchmarks.gate1_live_panel_v1_5_canary;
    if (v15 && v15.tools && v15.tools["sculta-doc"]) {
      const label = data.benchmarks.gate1_live_panel_v1_5 ? "Stage 1.5 Full Panel" : "Stage 1.5 smoke-3 Canary";
      const v15Status = v15.overall_gate1_status || v15.gate_status || "COMPLETE";
      if (canaryStamp) {
        canaryStamp.className = stampClass(v15Status === "GO" ? "pass" : "iterate");
        canaryStamp.textContent = `${label}: ${v15Status}`;
      }
      canarySlot.appendChild(
        el("div", { class: "bench-callout" }, [
          el("div", {}, [
            el("h3", { text: `${label} Results Loaded` }),
            el("p", { text: `Sculta-Doc oracle pass: ${fmt(v15.tools["sculta-doc"].pass_rate_pct, 2)}% · repair turns: ${fmt(v15.tools["sculta-doc"].mean_repair_turns, 2)} · blind visual: ${fmt(v15.tools["sculta-doc"].mean_blind_score, 2)} / 5.00.` })
          ]),
          el("span", { class: stampClass(v15Status === "GO" ? "pass" : "iterate"), text: v15Status })
        ])
      );
    } else if (canaryStamp) {
      canaryStamp.textContent = "Stage 1.5 smoke-3 canary running";
    }
  }

  const plates = document.getElementById("live-plates");
  if (plates) {
    plates.textContent = "";
    plates.appendChild(
      buildBarPlate(
        "Independent Oracle Pass Rate (%)",
        "24 live runs per candidate · higher is better",
        [
          { label: `Sculta-Doc (${sc.timed_out_runs} timeouts)`, value: sc.pass_rate_pct, display: `${fmt(sc.pass_rate_pct, 2)}% (${sc.verified_passes}/24)`, tone: "pass" },
          { label: `Chrome HTML (${ch.timed_out_runs} timeouts)`, value: ch.pass_rate_pct, display: `${fmt(ch.pass_rate_pct, 2)}% (${ch.verified_passes}/24)`, tone: "muted" },
          { label: `python-pptx (${px.timed_out_runs} timeouts)`, value: px.pass_rate_pct, display: `${fmt(px.pass_rate_pct, 2)}% (${px.verified_passes}/24)`, tone: "iterate" }
        ],
        100,
        "Zero-based 0–100% scale across Claude, Codex & Antigravity. Source: gate1_panel_summary.json.",
        "100%"
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Tokens per Passing Artifact",
        "effective cost · lower is better",
        [
          { label: "Sculta-Doc", value: sc.tokens_per_passing_artifact, display: `${fmt(sc.tokens_per_passing_artifact, 1)} tok`, tone: "pass" },
          { label: "Chrome HTML", value: ch.tokens_per_passing_artifact, display: `${fmt(ch.tokens_per_passing_artifact, 1)} tok`, tone: "muted" },
          { label: "python-pptx", value: px.tokens_per_passing_artifact, display: `${fmt(px.tokens_per_passing_artifact, 1)} tok`, tone: "iterate" }
        ],
        px.tokens_per_passing_artifact,
        `Raw completed-run mean: Sculta-Doc ${fmt(sc.mean_completion_tokens, 1)} vs Chrome ${fmt(ch.mean_completion_tokens, 1)} (${fmt(live.completion_token_reduction["vs_chrome-html"], 2)}×). Source: gate1_panel_summary.json.`,
        `${fmt(px.tokens_per_passing_artifact, 0)} tok`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Cost per Passing Artifact (USD)",
        "api-equivalent · lower is better",
        [
          { label: "Sculta-Doc", value: sc.cost_per_passing_artifact_usd, display: `$${fmt(sc.cost_per_passing_artifact_usd, 2)}`, tone: "pass" },
          { label: "Chrome HTML", value: ch.cost_per_passing_artifact_usd, display: `$${fmt(ch.cost_per_passing_artifact_usd, 2)}`, tone: "muted" },
          { label: "python-pptx", value: px.cost_per_passing_artifact_usd, display: `$${fmt(px.cost_per_passing_artifact_usd, 2)}`, tone: "iterate" }
        ],
        px.cost_per_passing_artifact_usd,
        "Includes failed and timed-out attempts spent per verified deliverable. Source: gate1_panel_summary.json.",
        `$${fmt(px.cost_per_passing_artifact_usd, 2)}`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Blind Visual Quality Score (0–5)",
        "48/48 non-author verdicts · higher is better",
        [
          { label: "Chrome HTML", value: ch.mean_blind_score, display: `${fmt(ch.mean_blind_score, 2)} / 5.00`, tone: "active" },
          { label: "Sculta-Doc (v1.0)", value: sc.mean_blind_score, display: `${fmt(sc.mean_blind_score, 2)} / 5.00`, tone: "iterate" },
          { label: "python-pptx", value: px.mean_blind_score, display: `${fmt(px.mean_blind_score, 2)} / 5.00`, tone: "muted" }
        ],
        5,
        "Visual gap (−0.65 vs Chrome) drove Stage 1.5 upgrades. Source: gate1_panel_summary.json.",
        "5.00"
      )
    );
  }

  const tbody = document.getElementById("live-provider-tbody");
  if (tbody && live.by_provider) {
    tbody.textContent = "";
    const providers = [
      ["claude", "Claude"],
      ["codex", "Codex"],
      ["agy", "Antigravity"]
    ];
    const tools = [
      ["sculta-doc", "Sculta-Doc"],
      ["chrome-html", "Chrome HTML"],
      ["python-pptx", "python-pptx"]
    ];
    for (const [pk, pLabel] of providers) {
      const pObj = live.by_provider[pk];
      if (!pObj) continue;
      for (const [tk, tLabel] of tools) {
        const row = pObj[tk];
        if (!row) continue;
        tbody.appendChild(
          el("tr", {}, [
            el("td", { text: pLabel }),
            el("td", { text: tLabel }),
            el("td", { class: "num", text: `${row.runs} (${row.timed_out_runs})` }),
            el("td", { class: "num", text: `${fmt(row.pass_rate_pct, 1)}%` }),
            el("td", { class: "num", text: fmtInt(row.mean_completion_tokens) }),
            el("td", { class: "num", text: row.tokens_per_passing_artifact ? fmtInt(row.tokens_per_passing_artifact) : "—" }),
            el("td", { class: "num", text: fmt(row.mean_repair_turns, 2) }),
            el("td", { class: "num", text: fmt(row.mean_blind_score, 2) }),
            el("td", { class: "num", text: row.cost_per_passing_artifact_usd ? `$${fmt(row.cost_per_passing_artifact_usd, 2)}` : "—" })
          ])
        );
      }
    }
  }
}

function hydrateAnchorTab(data) {
  const anc = data.benchmarks.original_sculta_vs_blender;
  const plates = document.getElementById("anchor-plates");
  if (plates) {
    plates.textContent = "";
    plates.appendChild(
      buildBarPlate(
        "Cold Eval Time (ms)",
        "8-model cold eval suite · lower is faster",
        [
          { label: "Original sculta", value: anc.cold_eval_ms.sculta, display: `${fmt(anc.cold_eval_ms.sculta, 1)} ms`, tone: "pass" },
          { label: "Blender 5.3 (bpy)", value: anc.cold_eval_ms.baseline, display: `${fmt(anc.cold_eval_ms.baseline, 1)} ms` }
        ],
        anc.cold_eval_ms.baseline,
        `${fmt(anc.cold_eval_ms.ratio, 1)}× faster cold startup and evaluation. Source: wrong-nebula/sculta.`,
        `${fmt(anc.cold_eval_ms.baseline, 1)} ms`
      )
    );
    plates.appendChild(
      buildBarPlate(
        "Verified Pass Rate (%)",
        "67 paired trials · higher is better",
        [
          { label: "Original sculta (floor)", value: anc.pass_rate_pct.sculta_low, display: `${fmt(anc.pass_rate_pct.sculta_low, 1)}–${fmt(anc.pass_rate_pct.sculta_high, 0)}%`, tone: "pass" },
          { label: "Blender 5.3 (bpy)", value: anc.pass_rate_pct.baseline, display: `${fmt(anc.pass_rate_pct.baseline, 1)}%`, tone: "muted" }
        ],
        100,
        `+${fmt(anc.pass_rate_pct.delta_pp, 1)} pp improvement at the lower bound. Source: wrong-nebula/sculta.`,
        "100%"
      )
    );
  }

  const tbody = document.getElementById("anchor-tbody");
  if (tbody) {
    tbody.textContent = "";
    const rows = [
      ["Cold eval latency", `${fmt(anc.cold_eval_ms.sculta, 1)} ms`, `${fmt(anc.cold_eval_ms.baseline, 1)} ms`, `${fmt(anc.cold_eval_ms.ratio, 1)}× faster`],
      ["Verified pass rate", `${fmt(anc.pass_rate_pct.sculta_low, 1)}–${fmt(anc.pass_rate_pct.sculta_high, 0)}%`, `${fmt(anc.pass_rate_pct.baseline, 1)}%`, `+${fmt(anc.pass_rate_pct.delta_pp, 1)} pp`],
      ["Completion tokens", "1.00× baseline", `${fmt(anc.completion_tokens_ratio, 2)}× higher`, `${fmt(anc.completion_tokens_ratio, 2)}× fewer`],
      ["Peak memory (RSS)", `${fmt(anc.peak_rss_mb.sculta_low, 1)}–${fmt(anc.peak_rss_mb.sculta_high, 1)} MB`, `${fmt(anc.peak_rss_mb.baseline, 0)} MB`, "16–37× leaner"],
      ["Binary size", `${fmt(anc.binary_mb.sculta, 1)} MB`, `${fmt(anc.binary_mb.baseline, 0)} MB`, "561× smaller"],
      ["MCP tool schema", `${anc.mcp_schema_tokens} tokens`, "No 4-tool budget", "<1,000 cap"]
    ];
    for (const cols of rows) {
      tbody.appendChild(
        el("tr", {}, [
          el("td", { text: cols[0] }),
          el("td", { class: "num", text: cols[1] }),
          el("td", { class: "num", text: cols[2] }),
          el("td", { class: "num", text: cols[3] })
        ])
      );
    }
  }
}

function hydrateProtocolTab(data) {
  const proto = data.protocol;
  const mechs = document.getElementById("protocol-mechs");
  if (mechs && Array.isArray(proto.mechanisms)) {
    mechs.textContent = "";
    for (const m of proto.mechanisms) {
      mechs.appendChild(
        el("div", { class: "mech-cell" }, [
          el("h3", { text: m.title }),
          el("p", { text: m.detail })
        ])
      );
    }
  }

  const exitBody = document.getElementById("exit-codes-tbody");
  if (exitBody && Array.isArray(proto.exit_codes)) {
    exitBody.textContent = "";
    for (const ex of proto.exit_codes) {
      exitBody.appendChild(
        el("tr", {}, [
          el("td", { class: "mono", text: ex.code }),
          el("td", { text: ex.meaning }),
          el("td", { text: ex.effect })
        ])
      );
    }
  }

  const tierBody = document.getElementById("tiers-tbody");
  if (tierBody && Array.isArray(proto.tiers)) {
    tierBody.textContent = "";
    for (const t of proto.tiers) {
      tierBody.appendChild(
        el("tr", {}, [
          el("td", { class: "mono", text: t.tier }),
          el("td", { text: t.strategy }),
          el("td", { text: t.examples })
        ])
      );
    }
  }
}

function renderSpecSheet(v, isExpanded = false) {
  const sheet = el(isExpanded ? "article" : "div", {
    class: isExpanded ? "spec-sheet expanded-item" : ""
  });
  const nodes = [];

  nodes.push(
    el("div", { class: "spec-top" }, [
      el("div", {}, [
        el("h3", { class: "spec-title", text: v.name }),
        el("p", { class: "spec-role", text: v.role })
      ]),
      el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
        el("span", { class: "stamp stamp-queued", text: v.stage }),
        el("span", { class: stampClass(v.state), text: v.status })
      ])
    ])
  );

  nodes.push(
    el("dl", { class: "spec-meta-strip" }, [
      el("div", {}, [
        el("dt", { text: "Replaces" }),
        el("dd", { text: v.replaces })
      ]),
      el("div", {}, [
        el("dt", { text: "Tier & Implementation Stack" }),
        el("dd", { text: `${v.tier} — ${v.language_stack}` })
      ])
    ])
  );

  nodes.push(el("p", { class: "spec-summary", text: v.summary }));

  nodes.push(
    el("div", { class: "spec-mid" }, [
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Primary Use Cases" }),
        el("ul", { class: "spec-list" }, v.use_cases.map((u) => el("li", { text: u })))
      ]),
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Minimal DSL / Source Example" }),
        el("pre", { class: "code-inset" }, [el("code", { text: v.example_snippet })])
      ])
    ])
  );

  nodes.push(
    el("div", { class: "spec-grid-bottom" }, [
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Deterministic Lints & Handoffs" }),
        el("div", { class: "lint-tags" }, v.killer_lints.map((l) => el("span", { class: "lint-tag", text: l }))),
        el("p", { class: "spec-subnote" }, [el("strong", { text: "Handoffs: " }), v.handoffs])
      ]),
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Explicit Amputations & Gate Exit" }),
        el("ul", { class: "spec-list", style: "margin-bottom:10px;" }, v.amputations.map((a) => el("li", { text: a }))),
        el("p", { class: "spec-subnote" }, [el("strong", { text: "Gate exit: " }), v.gate_threshold])
      ])
    ])
  );

  const isUmbrella = v.repo_url === "https://github.com/sculta-variants/sculta-variants";
  nodes.push(
    el("div", { class: "spec-links" }, [
      el("a", { class: "btn btn-vellum", href: v.repo_url, target: "_blank", rel: "noopener noreferrer" }, [
        isUmbrella ? "View Umbrella Repo" : "Open Repository",
        externalArrowSvg()
      ]),
      el("a", { class: "btn btn-vellum-ghost", href: v.doc_url, target: "_blank", rel: "noopener noreferrer" }, [
        "Read Stage Brief",
        externalArrowSvg()
      ])
    ])
  );

  if (isExpanded) {
    nodes.forEach((n) => sheet.appendChild(n));
    return sheet;
  }
  const frag = document.createDocumentFragment();
  nodes.forEach((n) => frag.appendChild(n));
  return frag;
}

function hydrateWavesAndVariants(data) {
  const variants = data.variants || [];
  let activeFilter = "all";
  let expandedMode = false;
  let selectedId = variants[1] ? variants[1].id : (variants[0] ? variants[0].id : null);

  const hashMatch = window.location.hash.match(/^#variant=([a-z0-9-]+)$/i);
  if (hashMatch && variants.some((v) => v.id === hashMatch[1])) {
    selectedId = hashMatch[1];
  }

  function filteredVariants() {
    if (activeFilter === "active") return variants.filter((v) => v.state === "done" || v.state === "active");
    if (activeFilter === "stage-2") return variants.filter((v) => v.stage.startsWith("Stage 2"));
    if (activeFilter === "stage-3") return variants.filter((v) => v.stage.startsWith("Stage 3"));
    return variants;
  }

  const indexEl = document.getElementById("variant-index");
  const detailEl = document.getElementById("variant-detail");
  const singleWrap = document.getElementById("binder-single");
  const expandedWrap = document.getElementById("binder-expanded");
  const toggleBtn = document.getElementById("toggle-binder-mode");

  function renderBinder() {
    const list = filteredVariants();
    if (!list.some((v) => v.id === selectedId) && list[0]) {
      selectedId = list[0].id;
    }

    if (singleWrap) singleWrap.hidden = expandedMode;
    if (expandedWrap) expandedWrap.hidden = !expandedMode;
    if (toggleBtn) toggleBtn.textContent = expandedMode ? "Single-Sheet Binder" : "Expand All Specs";

    if (expandedMode && expandedWrap) {
      expandedWrap.textContent = "";
      list.forEach((v) => expandedWrap.appendChild(renderSpecSheet(v, true)));
      return;
    }

    if (indexEl) {
      indexEl.textContent = "";
      list.forEach((v, idx) => {
        const selected = v.id === selectedId;
        const btn = el(
          "button",
          {
            class: "index-item",
            type: "button",
            role: "tab",
            id: `vtab-${v.id}`,
            "aria-selected": selected ? "true" : "false",
            "aria-controls": "variant-detail",
            tabindex: selected ? "0" : "-1"
          },
          [
            el("div", { class: "index-item-top" }, [
              el("span", { class: "index-item-name", text: v.name }),
              el("span", { class: "index-item-stage", text: v.stage })
            ]),
            el("span", { class: "index-item-role", text: v.role })
          ]
        );
        btn.addEventListener("click", () => {
          selectedId = v.id;
          renderBinder();
          history.replaceState(null, "", `#variant=${v.id}`);
        });
        btn.addEventListener("keydown", (e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") {
            e.preventDefault();
            const next = list[(idx + 1) % list.length];
            selectedId = next.id;
            renderBinder();
            const target = document.getElementById(`vtab-${next.id}`);
            if (target) target.focus();
          } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
            e.preventDefault();
            const prev = list[(idx - 1 + list.length) % list.length];
            selectedId = prev.id;
            renderBinder();
            const target = document.getElementById(`vtab-${prev.id}`);
            if (target) target.focus();
          }
        });
        indexEl.appendChild(btn);
      });
    }

    if (detailEl) {
      detailEl.textContent = "";
      const chosen = list.find((v) => v.id === selectedId);
      if (chosen) {
        detailEl.setAttribute("aria-labelledby", `vtab-${chosen.id}`);
        detailEl.appendChild(renderSpecSheet(chosen, false));
      }
    }
  }

  document.querySelectorAll(".filter-btn[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll(".filter-btn[data-filter]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      renderBinder();
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      expandedMode = !expandedMode;
      renderBinder();
    });
  }

  const waveList = document.getElementById("wave-list");
  if (waveList && Array.isArray(data.stages)) {
    waveList.textContent = "";
    for (const st of data.stages) {
      const chips = (st.modules || []).map((modId) => {
        const match = variants.find((v) => v.id === modId);
        const chip = el("button", { class: "mod-chip", type: "button", text: modId });
        chip.addEventListener("click", () => {
          if (match) {
            activeFilter = "all";
            document.querySelectorAll(".filter-btn[data-filter]").forEach((b) => {
              b.setAttribute("aria-pressed", b.dataset.filter === "all" ? "true" : "false");
            });
            expandedMode = false;
            selectedId = match.id;
            renderBinder();
          }
          document.getElementById("variants")?.scrollIntoView({ behavior: "smooth" });
        });
        return chip;
      });

      waveList.appendChild(
        el("div", { class: "wave-row" }, [
          el("div", { class: "wave-stage" }, [
            el("span", { class: "wave-label", text: st.label }),
            el("span", { class: stampClass(st.state), style: "width:fit-content;", text: st.status })
          ]),
          el("div", { class: "wave-body" }, [
            el("h3", { text: st.title }),
            el("p", { text: st.detail })
          ]),
          el("div", { class: "wave-modules" }, chips)
        ])
      );
    }
  }

  renderBinder();
}

function hydrateRepos(data) {
  const tbody = document.getElementById("repos-tbody");
  if (!tbody || !Array.isArray(data.repos)) return;
  tbody.textContent = "";
  for (const r of data.repos) {
    tbody.appendChild(
      el("tr", {}, [
        el("td", { class: "repo-name" }, [
          el("a", { href: r.url, target: "_blank", rel: "noopener noreferrer", text: r.name })
        ]),
        el("td", { text: r.role }),
        el("td", { class: "mono" }, [
          el("a", { href: `${r.url}/commit/${r.sha}`, target: "_blank", rel: "noopener noreferrer", text: r.short_sha })
        ]),
        el("td", { class: "mono", style: "white-space:nowrap;", text: r.date }),
        el("td", { text: r.subject })
      ])
    );
  }
}

async function boot() {
  initTabs();
  initScrollFadeListeners();
  initFlowChart(null);

  try {
    const res = await fetch("./data/status.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    initFlowChart(data.protocol);
    hydrateHeroAndOpening(data);
    hydrateSystemsTab(data);
    hydrateLivePanelTab(data);
    hydrateAnchorTab(data);
    hydrateProtocolTab(data);
    hydrateWavesAndVariants(data);
    hydrateRepos(data);
    syncScrollableTables();
  } catch (err) {
    const notice = document.getElementById("sync-notice");
    if (notice) notice.hidden = false;
    console.error("Failed to load ./data/status.json:", err);
  }
}

boot();
