const FALLBACK_FLOW = {
  eval: {
    title: "eval · Build & Check Draft",
    body: "Build the file against your current draft, run automatic checks, and optionally render a preview grid."
  },
  inspect: {
    title: "inspect · Read Bounds, Errors & Guides",
    body: "Read page sizes, errors, named targets, or starter guides without changing your draft."
  },
  tx: {
    title: "tx · Save Checkpoints & Undo Bad Edits",
    body: "Save checkpoints, undo bad edits, restore a prior snapshot, or lock a finished version."
  },
  export: {
    title: "export · Write Verified File + Sidecar",
    body: "Write the verified final file (.pdf, .svg, .png) alongside a matching .sculta-meta.json record."
  },
  rollback: {
    title: "Automatic Rollback · Exit Codes 1 & 3",
    body: "Syntax errors (exit 1) and failed layout checks (exit 3) restore the last working draft automatically so broken edits never persist."
  },
  oracle: {
    title: "External Verification · No Self-Grading",
    body: "Benchmarks verify every deliverable with external tools (Poppler PDF checks, PowerPoint structure checks, usvg/resvg SVG checks, ezdxf DXF audits, and planned kicad-cli), never the tool's own checker."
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

function stampClass(state, maturity) {
  if (maturity === "notional" || state === "queued" || state === "planned") {
    return "stamp stamp-notional";
  }
  if (state === "done" || state === "pass") return "stamp stamp-done";
  if (state === "iterate") return "stamp stamp-iterate";
  if (state === "active") return "stamp stamp-active";
  return "stamp stamp-notional";
}

function buildBarPlate(title, sub, rows, maxVal, footerNote, maxLabel) {
  const wrap = el("div", { class: "bench-plate" });
  wrap.appendChild(
    el("div", { class: "plate-head" }, [
      el("h3", { class: "plate-title", text: title }),
      el("span", { class: "plate-sub", text: sub })
    ])
  );
  let computedMax = Number(maxVal) > 0 ? Number(maxVal) : 0;
  for (const r of rows) {
    const rv = Number(r.value);
    if (Number.isFinite(rv)) computedMax = Math.max(computedMax, rv);
    if (r.spread && Number.isFinite(Number(r.spread.high))) {
      computedMax = Math.max(computedMax, Number(r.spread.high));
    }
  }
  const safeMax = computedMax > 0 ? computedMax : 1;
  let hasSliver = false;
  for (const r of rows) {
    const val = Number(r.value) || 0;
    const pct = Math.max(0, Math.min(100, (val / safeMax) * 100));
    const needsSliver = pct > 0 && pct < 1.2;
    if (needsSliver) hasSliver = true;
    const fillAttrs = {
      class: `bar-fill ${r.tone || ""}`.trim(),
      style: `width: ${pct.toFixed(2)}%;${needsSliver ? " min-width: 3px;" : ""}`
    };
    const trackChildren = [el("div", fillAttrs)];
    if (r.spread && Number.isFinite(Number(r.spread.high))) {
      const hasExplicitLow =
        r.spread.low !== undefined &&
        r.spread.low !== null &&
        Number.isFinite(Number(r.spread.low));
      const lowVal = hasExplicitLow ? Number(r.spread.low) : val;
      const highVal = Number(r.spread.high);
      const startVal = Math.min(lowVal, highVal);
      const endVal = Math.max(lowVal, highVal);
      const startPct = Math.max(0, Math.min(100, (startVal / safeMax) * 100));
      const endPct = Math.max(0, Math.min(100, (endVal / safeMax) * 100));
      if (endPct > startPct) {
        trackChildren.push(
          el("div", {
            class: "bar-whisker",
            style: `left: ${startPct.toFixed(2)}%; width: ${(endPct - startPct).toFixed(2)}%;`
          })
        );
      }
      if (hasExplicitLow && lowVal < val) {
        trackChildren.push(
          el("div", {
            class: `bar-whisker-cap${startPct <= 0.5 ? " is-start" : ""}`,
            style: `left: ${startPct.toFixed(2)}%;`
          })
        );
      } else if (endPct > startPct && pct > 0.5 && pct < 99.5 && !hasExplicitLow) {
        trackChildren.push(
          el("div", {
            class: "bar-whisker-dot",
            style: `left: ${pct.toFixed(2)}%;`
          })
        );
      }
      trackChildren.push(
        el("div", {
          class: `bar-whisker-cap${endPct >= 99.2 ? " is-end" : ""}`,
          style: `left: ${endPct.toFixed(2)}%;`
        })
      );
    }
    wrap.appendChild(
      el("div", { class: "bar-row" }, [
        el("div", { class: "bar-meta" }, [
          el("span", { text: r.label }),
          el("span", { class: "bar-val", text: r.display })
        ]),
        el("div", { class: "bar-track", "aria-hidden": "true" }, trackChildren)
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
  const sliverNote = "Bars below 1.2% of scale are drawn at a 3 px minimum visibility sliver (exact values labeled).";
  let finalNote = footerNote || "";
  if (hasSliver && !finalNote.includes("3 px minimum visibility sliver")) {
    finalNote = finalNote ? `${finalNote} ${sliverNote}` : sliverNote;
  }
  if (finalNote) {
    wrap.appendChild(el("p", { class: "axis-note", text: finalNote }));
  }
  return wrap;
}

function timeoutText(n) {
  return `${n} ${n === 1 ? "timeout" : "timeouts"}`;
}

let activeFlowCopy = { ...FALLBACK_FLOW };
let flowBound = false;

function initFlowChart(protocol) {
  activeFlowCopy = { ...FALLBACK_FLOW };
  if (protocol && Array.isArray(protocol.verbs)) {
    const map = {
      eval: "eval · Build & Check Draft",
      inspect: "inspect · Read Bounds, Errors & Guides",
      tx: "tx · Save Checkpoints & Undo Bad Edits",
      export: "export · Write Verified File + Sidecar"
    };
    for (const v of protocol.verbs) {
      if (map[v.name]) {
        activeFlowCopy[v.name] = { title: map[v.name], body: v.role };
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
    const info = activeFlowCopy[step] || activeFlowCopy.eval;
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

  if (!flowBound) {
    flowBound = true;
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
  }
  selectStep("eval");
}

function initCopyButtons() {
  const statusEl = document.getElementById("copy-status");
  document.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent || "");
        btn.textContent = "Copied";
        if (statusEl) statusEl.textContent = "Copied snippet to clipboard.";
        window.setTimeout(() => {
          btn.textContent = "Copy";
        }, 1600);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(target);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
        btn.textContent = "Press Ctrl/Cmd+C";
        if (statusEl) {
          statusEl.textContent = "Clipboard blocked — snippet selected; press Ctrl+C or Cmd+C to copy.";
        }
        window.setTimeout(() => {
          btn.textContent = "Copy";
        }, 2400);
      }
    });
  });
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
  return function activateTabById(id) {
    const idx = tabs.findIndex(
      (t, i) => t.id === id || (panels[i] && panels[i].id === id)
    );
    if (idx === -1) return false;
    activate(idx);
    return true;
  };
}

function activeLivePanel(data) {
  const b = data.benchmarks || {};
  if (b.gate1_live_panel_v1_5 && b.gate1_live_panel_v1_5.tools) {
    return {
      panel: b.gate1_live_panel_v1_5,
      label: b.gate1_live_panel_v1_5_label || "v1.5 full panel",
      sourceFile: b.gate1_live_panel_v1_5_source || "gate1_panel_v1_5_summary.json",
      reuseNote: b.gate1_live_panel_v1_5_reuse_note || ""
    };
  }
  if (b.gate1_live_panel_v1_5_canary && b.gate1_live_panel_v1_5_canary.tools) {
    return {
      panel: b.gate1_live_panel_v1_5_canary,
      label: b.gate1_live_panel_v1_5_canary_label || "v1.5.0 canary",
      sourceFile: b.gate1_live_panel_v1_5_canary_source || "gate1_panel_v1_5_canary_summary.json",
      reuseNote:
        b.gate1_live_panel_v1_5_canary_reuse_note ||
        "18 Headless Chrome and python-pptx runs reused from locked v1.5.1 flagship baselines"
    };
  }
  return {
    panel: b.gate1_live_panel_v1_0,
    label: "v1.0 baseline",
    sourceFile: "gate1_panel_summary.json",
    reuseNote: ""
  };
}

function hydrateHeroAndOpening(data) {
  const sys = data.benchmarks.gate1_systems.summary;
  const livePick = activeLivePanel(data);
  const live = livePick.panel;
  const scDoc = sys.sculta_doc;
  const chrome = sys.chrome_html_pdf;
  const scLive = live.tools["sculta-doc"];
  const chLive = live.tools["chrome-html"];
  const pxLive = live.tools["python-pptx"];
  const tokRatio =
    scLive.tokens_per_passing_artifact && chLive.tokens_per_passing_artifact
      ? chLive.tokens_per_passing_artifact / scLive.tokens_per_passing_artifact
      : null;

  const setKpi = (key, value) => {
    const node = document.querySelector(`[data-kpi="${key}"]`);
    if (node) node.textContent = value;
  };
  setKpi("live-pass", `${fmt(scLive.pass_rate_pct, scLive.pass_rate_pct === 100 ? 0 : 1)}% (${scLive.verified_passes}/${scLive.runs})`);
  setKpi("tok-ratio", tokRatio ? `${fmt(tokRatio, 1)}×` : "—");
  setKpi("doc-speedup", `${fmt(sys.ratios.warm_speedup_vs_chrome_pdf_plus_png, 0)}×`);
  const g2 = data.benchmarks.gate2_systems;
  const g2Status = g2 && g2.systems_gate_status;
  const g2S2d = g2 && g2.summary && g2.summary.sculta_2d;
  const g2Total = g2 && g2.summary && g2.summary.tasks_total;
  const g2Lbl = document.querySelector(`[data-kpi-lbl="gate2-sys"]`);
  if (g2Status === "PASS" && g2S2d && g2Total) {
    setKpi("gate2-sys", `${g2S2d.oracle_passed}/${g2Total}`);
    if (g2Lbl) g2Lbl.textContent = `Sculta-2D Gate 2 (${fmt(g2S2d.warm_p50_ms, 1)} ms p50)`;
  } else {
    setKpi("gate2-sys", `${sys.mcp_schema_tokens} tok`);
    if (g2Lbl) g2Lbl.textContent = "Sculta-Doc prompt size";
  }

  const passLbl = document.querySelector(`[data-kpi-lbl="live-pass"]`);
  if (passLbl) passLbl.textContent = `Verified pass (${livePick.label})`;

  const metric = document.getElementById("schematic-metric");
  if (metric) metric.textContent = `${fmt(scDoc.warm_p50_ms, 2)} ms median render`;

  const agentSub = document.getElementById("opening-agent-sub");
  const totalRuns = (scLive.runs || 0) + (chLive.runs || 0) + (pxLive.runs || 0);
  if (agentSub) agentSub.textContent = `${livePick.label} · n = ${totalRuns}`;

  const agentHost = document.getElementById("opening-agent-bars");
  if (agentHost) {
    agentHost.textContent = "";
    const rows = [
      {
        label: "Sculta-Doc (verified pass)",
        value: scLive.pass_rate_pct,
        display: `${fmt(scLive.pass_rate_pct, 1)}% · ${scLive.verified_passes}/${scLive.runs}`,
        tone: "pass"
      },
      {
        label: "Headless Chrome (pass)",
        value: chLive.pass_rate_pct,
        display: `${fmt(chLive.pass_rate_pct, 1)}% · ${chLive.verified_passes}/${chLive.runs}`,
        tone: "muted"
      },
      {
        label: "python-pptx (pass)",
        value: pxLive.pass_rate_pct,
        display: `${fmt(pxLive.pass_rate_pct, 1)}% · ${pxLive.verified_passes}/${pxLive.runs}`,
        tone: "iterate"
      }
    ];
    for (const r of rows) {
      const pct = Math.max(0, Math.min(100, r.value || 0));
      agentHost.appendChild(
        el("div", { class: "bar-row" }, [
          el("div", { class: "bar-meta" }, [
            el("span", { text: r.label }),
            el("span", { class: "bar-val", text: r.display })
          ]),
          el("div", { class: "bar-track", "aria-hidden": "true" }, [
            el("div", {
              class: `bar-fill ${r.tone}`.trim(),
              style: `width:${pct.toFixed(1)}%;`
            })
          ])
        ])
      );
    }
  }

  const agentNote = document.getElementById("opening-agent-note");
  if (agentNote) {
    const reuseNote = livePick.reuseNote ? ` ${livePick.reuseNote}.` : "";
    const isOgLive =
      live.blind_gate_basis === "mean_oracle_gated_blind_score" &&
      Number.isFinite(scLive.mean_oracle_gated_blind_score) &&
      Number.isFinite(chLive.mean_oracle_gated_blind_score);
    const visualNote = isOgLive
      ? `${fmt(scLive.mean_oracle_gated_blind_score, 2)}/5 visual with failure penalty (vs ${fmt(chLive.mean_oracle_gated_blind_score, 2)} Headless Chrome; raw ${fmt(scLive.mean_blind_score, 2)} vs ${fmt(chLive.mean_blind_score, 2)})`
      : `${fmt(scLive.mean_blind_score, 2)}/5 visual score (vs ${fmt(chLive.mean_blind_score, 2)} Headless Chrome)`;
    agentNote.textContent = `Across Claude, Codex, and Antigravity: ${fmtInt(scLive.tokens_per_passing_artifact)} tokens per valid doc (vs ${fmtInt(chLive.tokens_per_passing_artifact)} Headless Chrome) and ${visualNote}. Render speed: ${fmt(scDoc.warm_p50_ms, 2)} ms vs ${fmt(chrome.pdf_plus_png_p50_ms, 2)} ms (${fmt(sys.ratios.warm_speedup_vs_chrome_pdf_plus_png, 0)}×).${reuseNote} Source: ${livePick.sourceFile}.`;
  }

  const tbOracle = document.getElementById("tb-oracle");
  if (tbOracle) tbOracle.textContent = `${scDoc.oracle_passed}/${sys.tasks_total} · ${sys.mcp_schema_tokens} TOK`;
  const tbMcp = document.getElementById("tb-mcp");
  if (tbMcp) {
    if (g2Status === "PASS" && g2S2d && g2Total) {
      tbMcp.textContent = `${g2S2d.oracle_passed}/${g2Total} · ${g2S2d.dxf_passed}/${g2S2d.dxf_total} DXF`;
      tbMcp.className = "tb-v pass";
    } else if (g2Status === "FAIL") {
      tbMcp.textContent = "SYSTEMS FAIL";
      tbMcp.className = "tb-v iterate";
    } else if (g2Status === "INCOMPLETE") {
      tbMcp.textContent = "INCOMPLETE";
      tbMcp.className = "tb-v active";
    } else {
      tbMcp.textContent = "REPORT UNAVAILABLE";
      tbMcp.className = "tb-v";
    }
  }
  const tbUpdated = document.getElementById("tb-updated");
  if (tbUpdated) tbUpdated.textContent = `SHEET 01 · ${(data.generated_at || "").slice(0, 10)}`;
  const syncTs = document.getElementById("footer-sync-ts");
  if (syncTs) syncTs.textContent = `SYNC: ${data.generated_at}`;
  const reposTag = document.getElementById("repos-sheet-tag");
  if (reposTag && Array.isArray(data.repos)) {
    reposTag.textContent = `SHEET 05 · ${data.repos.length} REPOS`;
  }
  const stage2 = Array.isArray(data.stages) ? data.stages.find((st) => st.id === "stage-2") : null;
  if (stage2 && stage2.maturity === "built") {
    const tbRev = document.getElementById("tb-rev");
    if (tbRev) tbRev.textContent = "REV 2.4";
    const tbGate = document.getElementById("tb-gate");
    if (tbGate) {
      tbGate.textContent = "STAGE 2.4";
      tbGate.className = g2Status === "FAIL" ? "tb-v iterate" : "tb-v active";
    }
  }

  const openingWaves = document.getElementById("opening-waves-tbody");
  if (openingWaves && Array.isArray(data.stages)) {
    openingWaves.textContent = "";
    const s2Focus = g2Status === "PASS" && g2S2d && g2Total
      ? `5 packs, DXF, Gate 2 sys PASS (${g2S2d.oracle_passed}/${g2Total})`
      : (g2Status === "FAIL"
        ? "5 packs, DXF, Gate 2 sys FAIL"
        : (g2Status === "INCOMPLETE"
          ? "5 packs, DXF, Gate 2 incomplete"
          : "5 packs, DXF, report unavailable"));
    const shortFocus = {
      "stage-0": "Shared core & checkers",
      "stage-1": `72-run baseline (${fmt(data.benchmarks.gate1_live_panel_v1_0.tools["sculta-doc"].pass_rate_pct, 1)}% pass)`,
      "stage-1-5": "Polish, Tufte micro-visuals & recipes",
      "stage-2": s2Focus,
      "stage-3": "8 expansion briefs (unbuilt)"
    };
    for (const st of data.stages) {
      openingWaves.appendChild(
        el("tr", {}, [
          el("td", {}, [el("a", { href: "#waves", text: st.label })]),
          el("td", {}, [el("span", { class: stampClass(st.state, st.maturity), text: st.status })]),
          el("td", { text: shortFocus[st.id] || st.title })
        ])
      );
    }
  }
}

function hydrateSpecimens(data) {
  const grid = document.getElementById("specimen-grid");
  const dialog = document.getElementById("specimen-dialog");
  const dTag = document.getElementById("specimen-dialog-tag");
  const dTitle = document.getElementById("specimen-dialog-title");
  const dMat = document.getElementById("specimen-dialog-mat");
  const dProv = document.getElementById("specimen-dialog-prov");
  const dClose = document.getElementById("specimen-dialog-close");
  const items = data.specimens || [];
  if (!grid || !items.length) return;

  const openModal = (item) => {
    if (!dialog || !dMat) return;
    if (dTag) dTag.textContent = item.tag;
    if (dTitle) dTitle.textContent = item.title;
    dMat.textContent = "";
    dMat.appendChild(el("img", { src: item.src, alt: item.alt }));
    if (dProv) dProv.textContent = item.provenance;
    if (typeof dialog.showModal === "function") dialog.showModal();
  };

  if (dClose && dialog) {
    dClose.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  grid.textContent = "";
  for (const item of items) {
    const thumbBtn = el(
      "button",
      {
        class: "specimen-trigger",
        type: "button",
        "aria-label": `Open full preview of ${item.title}`
      },
      [
        el("div", { class: "specimen-mat" }, [
          el("img", { src: item.src, alt: item.alt })
        ])
      ]
    );
    thumbBtn.addEventListener("click", () => openModal(item));

    const inspectBtn = el("button", {
      class: "specimen-action",
      type: "button",
      text: "View full size"
    });
    inspectBtn.addEventListener("click", () => openModal(item));

    grid.appendChild(
      el("article", { class: "specimen-plate" }, [
        el("div", { class: "specimen-plate-head" }, [
          el("span", { text: item.tag })
        ]),
        thumbBtn,
        el("div", { class: "specimen-body" }, [
          el("div", { class: "specimen-title-row" }, [
            el("h3", { class: "specimen-title", text: item.title }),
            el("span", { class: stampClass(item.badge_tone, "built"), text: item.badge })
          ]),
          el("p", { class: "specimen-caption", text: item.caption }),
          inspectBtn
        ])
      ])
    );
  }
}

function hydrateLivePanelTab(data) {
  const latestPick = activeLivePanel(data);
  const fastPanel = data.benchmarks.gate1_live_panel_v1_5_fast_canary;
  const v1Panel = data.benchmarks.gate1_live_panel_v1_0;
  const totalRunsOf = (p) => (p && p.tools
    ? (p.tools["sculta-doc"].runs || 0) + (p.tools["chrome-html"].runs || 0) + (p.tools["python-pptx"].runs || 0)
    : 0);
  const v1Total = totalRunsOf(v1Panel);
  const fastTotal = totalRunsOf(fastPanel);
  const latestTotal = totalRunsOf(latestPick.panel);

  const latestBtn = document.getElementById("runset-latest-btn");
  const fastBtn = document.getElementById("runset-fast-btn");
  const v1Btn = document.getElementById("runset-v1-btn");
  if (latestBtn) latestBtn.textContent = `${latestPick.label} (${latestTotal} runs)`;
  if (fastBtn) {
    if (fastPanel && fastPanel.tools) {
      fastBtn.hidden = false;
      fastBtn.textContent = `${data.benchmarks.gate1_live_panel_v1_5_fast_canary_label || "v1.5.4 fast canary"} (${fastTotal} runs)`;
    } else {
      fastBtn.hidden = true;
    }
  }
  if (v1Btn) v1Btn.textContent = `v1.0 Baseline (${v1Total} runs)`;

  function renderRunset(mode) {
    let pick;
    if (mode === "v1" && v1Panel) {
      pick = {
        panel: v1Panel,
        label: "v1.0 baseline",
        sourceFile: "gate1_panel_summary.json",
        totalRuns: v1Total,
        isV1: true,
        isFast: false,
        reuseNote: "",
        judgeNote: "2 flagship judges/run."
      };
    } else if (mode === "fast" && fastPanel && fastPanel.tools) {
      pick = {
        panel: fastPanel,
        label: data.benchmarks.gate1_live_panel_v1_5_fast_canary_label || "v1.5.4 fast canary",
        sourceFile: data.benchmarks.gate1_live_panel_v1_5_fast_canary_source || "gate1_panel_v1_5_4_fast_canary_summary.json",
        totalRuns: fastTotal,
        isV1: false,
        isFast: true,
        reuseNote: ` (${data.benchmarks.gate1_live_panel_v1_5_fast_canary_reuse_note || "18 Headless Chrome and python-pptx runs reused from locked v1.5.2 fast baselines"})`,
        judgeNote: "1 fast judge/run — compare visual scores within tier."
      };
    } else {
      pick = {
        panel: latestPick.panel,
        label: latestPick.label,
        sourceFile: latestPick.sourceFile,
        totalRuns: latestTotal,
        isV1: latestPick.sourceFile === "gate1_panel_summary.json",
        isFast: false,
        reuseNote: latestPick.reuseNote ? ` (${latestPick.reuseNote})` : "",
        judgeNote: "2 flagship judges/run."
      };
    }
    const live = pick.panel;
    const sc = live.tools["sculta-doc"];
    const ch = live.tools["chrome-html"];
    const px = live.tools["python-pptx"];
    const status = live.overall_gate1_status || live.gate_status || "COMPLETE";
    const v1Blind = v1Panel && v1Panel.tools ? v1Panel.tools["sculta-doc"].mean_blind_score : null;
    const hasOracleGated =
      live.blind_gate_basis === "mean_oracle_gated_blind_score" &&
      Number.isFinite(sc.mean_oracle_gated_blind_score) &&
      Number.isFinite(ch.mean_oracle_gated_blind_score);

    const verdictSlot = document.getElementById("live-verdict-slot");
    if (verdictSlot) {
      verdictSlot.textContent = "";
      const ratioTok = ch.tokens_per_passing_artifact && sc.tokens_per_passing_artifact
        ? ch.tokens_per_passing_artifact / sc.tokens_per_passing_artifact
        : null;
      const ratioPptx = px.tokens_per_passing_artifact && sc.tokens_per_passing_artifact
        ? px.tokens_per_passing_artifact / sc.tokens_per_passing_artifact
        : null;
      const headline = hasOracleGated
        ? `${pick.label} (${pick.totalRuns} runs): ${fmt(sc.pass_rate_pct, 1)}% verified pass · ${fmt(sc.mean_oracle_gated_blind_score, 2)}/5 visual (checked runs)`
        : `${pick.label} (${pick.totalRuns} runs): ${fmt(sc.pass_rate_pct, 1)}% verified pass · ${fmt(sc.mean_blind_score, 2)}/5 visual`;
      const bodyText = pick.isV1
        ? `Sculta\u2011Doc passed ${fmt(sc.pass_rate_pct, 1)}% of independent PDF checks (${sc.verified_passes}/${sc.runs}, ${timeoutText(sc.timed_out_runs)}) and used ${fmt(ratioTok, 1)}× fewer tokens per valid document than Headless Chrome (${fmt(ratioPptx, 1)}× vs python-pptx). Fix retries (${fmt(sc.mean_repair_turns, 2)}) and visual score (${fmt(sc.mean_blind_score, 2)} vs Headless Chrome ${fmt(ch.mean_blind_score, 2)}) kept the gate at ${status}.`
        : pick.isFast
          ? `Fast-tier models matched flagship reliability (${fmt(sc.pass_rate_pct, 1)}% pass, ${timeoutText(sc.timed_out_runs)}) at $${fmt(sc.cost_per_passing_artifact_usd, 4)} per valid doc. Compared to Headless Chrome (${fmt(ch.pass_rate_pct, 1)}% pass, ${fmt(ch.mean_blind_score, 2)}/5 visual), Sculta\u2011Doc used ${fmt(ratioTok, 2)}× fewer tokens per valid document and averaged ${fmt(sc.mean_repair_turns, 2)} fix retries (${pick.judgeNote}).`
          : hasOracleGated
            ? `${v1Blind !== null ? `Up from ${fmt(v1Blind, 2)}/5 raw in v1.0. ` : ""}Visual quality with failure penalty (v2 Gate 1: failed or timed-out runs score 0) reached ${fmt(sc.mean_oracle_gated_blind_score, 2)}/5 vs ${fmt(ch.mean_oracle_gated_blind_score, 2)}/5 Headless Chrome (raw across all runs: ${fmt(sc.mean_blind_score, 2)}/5 vs ${fmt(ch.mean_blind_score, 2)}/5). Sculta\u2011Doc passed ${fmt(sc.pass_rate_pct, 1)}% (${sc.verified_passes}/${sc.runs}, ${timeoutText(sc.timed_out_runs)}) vs Headless Chrome ${fmt(ch.pass_rate_pct, 1)}%, used ${fmt(ratioTok, 2)}× fewer tokens per valid document, and averaged ${fmt(sc.mean_repair_turns, 2)} fix retries (${pick.judgeNote}).`
            : `${v1Blind !== null ? `Up from ${fmt(v1Blind, 2)}/5 in v1.0. ` : ""}Compared to Headless Chrome (${fmt(ch.pass_rate_pct, 1)}% pass, ${fmt(ch.mean_blind_score, 2)}/5 visual), Sculta\u2011Doc used ${fmt(ratioTok, 2)}× fewer tokens per valid document and averaged ${fmt(sc.mean_repair_turns, 2)} fix retries (${pick.judgeNote}).`;
      verdictSlot.appendChild(
        el("div", { class: status === "GO" ? "bench-callout" : "bench-callout iterate" }, [
          el("div", {}, [
            el("h3", { text: headline }),
            el("p", { text: bodyText })
          ]),
          el("span", { class: stampClass(status === "GO" ? "pass" : "iterate", "built"), text: status })
        ])
      );
    }

    const plates = document.getElementById("live-plates");
    if (plates) {
      plates.textContent = "";
      plates.appendChild(
        buildBarPlate(
          "Verified Pass Rate (%)",
          `${pick.label} · ${sc.runs} runs per tool · higher is better`,
          [
            { label: `Sculta-Doc (${timeoutText(sc.timed_out_runs)})`, value: sc.pass_rate_pct, display: `${fmt(sc.pass_rate_pct, 1)}% (${sc.verified_passes}/${sc.runs})`, tone: "pass" },
            { label: `Headless Chrome (${timeoutText(ch.timed_out_runs)})`, value: ch.pass_rate_pct, display: `${fmt(ch.pass_rate_pct, 1)}% (${ch.verified_passes}/${ch.runs})`, tone: "muted" },
            { label: `python-pptx (${timeoutText(px.timed_out_runs)})`, value: px.pass_rate_pct, display: `${fmt(px.pass_rate_pct, 1)}% (${px.verified_passes}/${px.runs})`, tone: "iterate" }
          ],
          100,
          `Independent PDF and PowerPoint checks across Claude, Codex, and Antigravity. Source: ${pick.sourceFile} (bundled in data/status.json).`,
          "100%"
        )
      );

      const maxTok = Math.max(sc.tokens_per_passing_artifact || 0, ch.tokens_per_passing_artifact || 0, px.tokens_per_passing_artifact || 0);
      plates.appendChild(
        buildBarPlate(
          "Tokens per Valid Document",
          "includes failed attempts · lower is cheaper",
          [
            { label: "Sculta-Doc", value: sc.tokens_per_passing_artifact, display: `${fmtInt(sc.tokens_per_passing_artifact)} tok`, tone: "pass" },
            { label: "Headless Chrome", value: ch.tokens_per_passing_artifact, display: `${fmtInt(ch.tokens_per_passing_artifact)} tok`, tone: "muted" },
            { label: "python-pptx", value: px.tokens_per_passing_artifact, display: `${fmtInt(px.tokens_per_passing_artifact)} tok`, tone: "iterate" }
          ],
          maxTok,
          `Counts tokens wasted on failed and timed-out runs too. Source: ${pick.sourceFile} (bundled in data/status.json).`,
          `${fmtInt(maxTok)} tok`
        )
      );

      const maxCost = Math.max(sc.cost_per_passing_artifact_usd || 0, ch.cost_per_passing_artifact_usd || 0, px.cost_per_passing_artifact_usd || 0);
      plates.appendChild(
        buildBarPlate(
          "Estimated Cost per Valid Doc (USD)",
          "API-equivalent · lower is cheaper",
          [
            { label: "Sculta-Doc", value: sc.cost_per_passing_artifact_usd, display: `$${fmt(sc.cost_per_passing_artifact_usd, 2)}`, tone: "pass" },
            { label: "Headless Chrome", value: ch.cost_per_passing_artifact_usd, display: `$${fmt(ch.cost_per_passing_artifact_usd, 2)}`, tone: "muted" },
            { label: "python-pptx", value: px.cost_per_passing_artifact_usd, display: `$${fmt(px.cost_per_passing_artifact_usd, 2)}`, tone: "iterate" }
          ],
          maxCost,
          `Real cost to finish one deliverable that passes independent checks. Source: ${pick.sourceFile} (bundled in data/status.json).`,
          `$${fmt(maxCost, 2)}`
        )
      );

      plates.appendChild(
        hasOracleGated
          ? buildBarPlate(
              "Visual Quality — Checked Runs (0–5)",
              "failed or timed-out runs score 0 (v2 oracle-gated)",
              [
                { label: `Sculta-Doc (${pick.label})`, value: sc.mean_oracle_gated_blind_score, display: `${fmt(sc.mean_oracle_gated_blind_score, 2)} / 5.00`, tone: "pass" },
                { label: "Headless Chrome", value: ch.mean_oracle_gated_blind_score, display: `${fmt(ch.mean_oracle_gated_blind_score, 2)} / 5.00`, tone: "muted" },
                { label: "python-pptx", value: px.mean_oracle_gated_blind_score, display: `${fmt(px.mean_oracle_gated_blind_score, 2)} / 5.00`, tone: "iterate" }
              ],
              5,
              `Failed or timed-out runs score 0. Raw averages across all runs: Sculta-Doc ${fmt(sc.mean_blind_score, 2)}, Headless Chrome ${fmt(ch.mean_blind_score, 2)}, python-pptx ${fmt(px.mean_blind_score, 2)}. ${pick.judgeNote} Source: ${pick.sourceFile}.`,
              "5.00"
            )
          : buildBarPlate(
              "Blind Visual Quality (0–5)",
              `${pick.isFast ? "1 fast judge/run · within-tier only" : "2 flagship judges/run · higher is better"}`,
              [
                { label: `Sculta-Doc (${pick.label})`, value: sc.mean_blind_score, display: `${fmt(sc.mean_blind_score, 2)} / 5.00`, tone: "pass" },
                { label: "Headless Chrome", value: ch.mean_blind_score, display: `${fmt(ch.mean_blind_score, 2)} / 5.00`, tone: "muted" },
                { label: "python-pptx", value: px.mean_blind_score, display: `${fmt(px.mean_blind_score, 2)} / 5.00`, tone: "iterate" }
              ],
              5,
              `Scores rated without knowing which tool created the page. ${pick.judgeNote} Source: ${pick.sourceFile}.`,
              "5.00"
            )
      );
    }

    const tableHeading = document.getElementById("live-table-heading");
    if (tableHeading) tableHeading.textContent = `Provider Breakdown: ${pick.label} (${pick.totalRuns} runs)`;

    const tableNote = document.getElementById("live-table-note");
    if (tableNote) {
      const ogTableNote = hasOracleGated
        ? " Visual Score shows checked-run average where failed/timed-out runs score 0 (raw average in parentheses)."
        : "";
      tableNote.textContent = `Per-provider results from ${pick.label} across Claude, Codex, and Antigravity.${pick.reuseNote} ${pick.judgeNote}${ogTableNote} Source: ${pick.sourceFile} (bundled in data/status.json).`;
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
        ["chrome-html", "Headless Chrome"],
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
              el("td", {
                class: "num",
                text: hasOracleGated && Number.isFinite(row.mean_oracle_gated_blind_score)
                  ? `${fmt(row.mean_oracle_gated_blind_score, 2)} (${row.mean_blind_score != null ? fmt(row.mean_blind_score, 2) : "—"} raw)`
                  : fmt(row.mean_blind_score, 2)
              }),
              el("td", { class: "num", text: row.cost_per_passing_artifact_usd ? `$${fmt(row.cost_per_passing_artifact_usd, 2)}` : "—" })
            ])
          );
        }
      }
    }
    syncScrollableTables();
  }

  const runsetBtns = Array.from(document.querySelectorAll(".filter-btn[data-runset]"));
  runsetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.runset === "v1" ? "v1" : (btn.dataset.runset === "fast" ? "fast" : "latest");
      runsetBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      renderRunset(mode);
    });
  });

  renderRunset("latest");
}

function svgEl(tag, attrs = {}, children = []) {
  const ns = "http://www.w3.org/2000/svg";
  const node = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function formatSignedDelta(delta, digits = 2, suffix = "", isInt = false) {
  if (!Number.isFinite(delta)) return "—";
  const rounded = isInt ? Math.round(delta) : Number(delta.toFixed(digits));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "\u2212" : "";
  const absStr = isInt
    ? Math.abs(rounded).toLocaleString("en-US")
    : Math.abs(rounded).toLocaleString("en-US", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      });
  return `${sign}${absStr}${suffix}`;
}

function separateLabelPair(ySc, yCh, minGap = 13, minY = 20, maxY = 108) {
  const items = [
    { key: "sc", y: ySc },
    { key: "ch", y: yCh }
  ].sort((a, b) => a.y - b.y || (a.key === "sc" ? -1 : 1));
  const gap = items[1].y - items[0].y;
  if (gap < minGap) {
    const push = (minGap - gap) / 2;
    items[0].y -= push;
    items[1].y += push;
  }
  if (items[0].y < minY) {
    items[0].y = minY;
    items[1].y = Math.max(items[1].y, minY + minGap);
  }
  if (items[1].y > maxY) {
    items[1].y = maxY;
    items[0].y = Math.min(items[0].y, maxY - minGap);
  }
  const out = {};
  for (const it of items) out[it.key] = it.y;
  return out;
}

function hydrateSlopegraph(data) {
  const slot = document.getElementById("live-slopegraph-slot");
  if (!slot) return;
  const b = (data && data.benchmarks) || {};
  const v1 = b.gate1_live_panel_v1_0;
  const latestPick = activeLivePanel(data);
  const latest = latestPick && latestPick.panel;
  const hasDistinct =
    v1 &&
    v1.tools &&
    latest &&
    latest.tools &&
    v1 !== latest &&
    v1.tools["sculta-doc"] &&
    v1.tools["chrome-html"] &&
    latest.tools["sculta-doc"] &&
    latest.tools["chrome-html"];

  if (!hasDistinct) {
    slot.hidden = true;
    slot.textContent = "";
    return;
  }

  slot.hidden = false;
  slot.textContent = "";

  const v1Sc = v1.tools["sculta-doc"];
  const v1Ch = v1.tools["chrome-html"];
  const ltSc = latest.tools["sculta-doc"];
  const ltCh = latest.tools["chrome-html"];
  const verMatch = String(latestPick.label || "").match(/v\d+(?:\.\d+)*/i);
  const endTag = verMatch ? verMatch[0] : "latest";
  const headingLabel = latestPick.label
    ? latestPick.label.replace(/\b[a-z]/g, (m) => m.toUpperCase()).replace(/\bV(\d)/g, "v$1")
    : "Latest";

  const metrics = [
    {
      key: "pass_rate_pct",
      title: "Verified Pass (%)",
      direction: "higher is better",
      higherBetter: true,
      fmtVal: (v) => `${fmt(v, 1)}%`,
      deltaStr: formatSignedDelta(Number(ltSc.pass_rate_pct) - Number(v1Sc.pass_rate_pct), 1, " pp", false),
      sc0: Number(v1Sc.pass_rate_pct),
      sc1: Number(ltSc.pass_rate_pct),
      ch0: Number(v1Ch.pass_rate_pct),
      ch1: Number(ltCh.pass_rate_pct)
    },
    {
      key: "tokens_per_passing_artifact",
      title: "Tokens / Valid Doc",
      direction: "lower is better",
      higherBetter: false,
      fmtVal: (v) => fmtInt(v),
      deltaStr: formatSignedDelta(
        Math.round(Number(ltSc.tokens_per_passing_artifact)) - Math.round(Number(v1Sc.tokens_per_passing_artifact)),
        0,
        "",
        true
      ),
      sc0: Number(v1Sc.tokens_per_passing_artifact),
      sc1: Number(ltSc.tokens_per_passing_artifact),
      ch0: Number(v1Ch.tokens_per_passing_artifact),
      ch1: Number(ltCh.tokens_per_passing_artifact)
    },
    {
      key: "mean_repair_turns",
      title: "Fix Retries",
      direction: "lower is better",
      higherBetter: false,
      fmtVal: (v) => fmt(v, 2),
      deltaStr: formatSignedDelta(Number(ltSc.mean_repair_turns) - Number(v1Sc.mean_repair_turns), 2, "", false),
      sc0: Number(v1Sc.mean_repair_turns),
      sc1: Number(ltSc.mean_repair_turns),
      ch0: Number(v1Ch.mean_repair_turns),
      ch1: Number(ltCh.mean_repair_turns)
    },
    {
      key: "mean_blind_score",
      title: "Raw Visual (/5)",
      direction: "all runs, no failure penalty · higher is better",
      higherBetter: true,
      fmtVal: (v) => fmt(v, 2),
      deltaStr: formatSignedDelta(Number(ltSc.mean_blind_score) - Number(v1Sc.mean_blind_score), 2, "", false),
      sc0: Number(v1Sc.mean_blind_score),
      sc1: Number(ltSc.mean_blind_score),
      ch0: Number(v1Ch.mean_blind_score),
      ch1: Number(ltCh.mean_blind_score)
    }
  ];

  const section = el("div", { class: "slopegraph-section" }, [
    el("div", { class: "slopegraph-head" }, [
      el("h3", {
        class: "plate-title",
        text: `Trajectory: v1.0 Baseline → ${headingLabel}`
      }),
      el("div", { class: "slopegraph-legend" }, [
        el("span", { class: "slope-leg-item" }, [
          el("span", { class: "slope-swatch", "aria-hidden": "true" }),
          "Sculta-Doc"
        ]),
        el("span", { class: "slope-leg-item" }, [
          el("span", { class: "slope-swatch ref", "aria-hidden": "true" }),
          "Headless Chrome (muted reference)"
        ])
      ])
    ])
  ]);

  const grid = el("div", { class: "slopegraph-grid" });

  for (const m of metrics) {
    const vals = [m.sc0, m.sc1, m.ch0, m.ch1].filter((v) => Number.isFinite(v));
    if (vals.length < 4) continue;
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = rawMax - rawMin || 1;
    const domMin = rawMin - span * 0.14;
    const domMax = rawMax + span * 0.14;

    const xL = 72;
    const xR = 176;
    const yTop = 22;
    const yBot = 104;
    const yOf = (v) => yBot - ((v - domMin) / (domMax - domMin)) * (yBot - yTop);

    const ySc0 = yOf(m.sc0);
    const ySc1 = yOf(m.sc1);
    const yCh0 = yOf(m.ch0);
    const yCh1 = yOf(m.ch1);

    const leftLbl = separateLabelPair(ySc0, yCh0, 15, 16, 110);
    const rightLbl = separateLabelPair(ySc1, yCh1, 15, 16, 110);

    const delta = m.sc1 - m.sc0;
    const improved = m.higherBetter ? delta > 0 : delta < 0;
    const worsened = m.higherBetter ? delta < 0 : delta > 0;
    const deltaCls = improved ? "slope-delta is-good" : worsened ? "slope-delta is-bad" : "slope-delta";

    const titleId = `slope-t-${m.key}`;
    const descId = `slope-d-${m.key}`;
    const svg = svgEl(
      "svg",
      {
        class: "slope-svg",
        viewBox: "0 0 248 134",
        role: "img",
        "aria-labelledby": `${titleId} ${descId}`
      },
      [
        svgEl("title", { id: titleId }, [`${m.title}: v1.0 to ${endTag}`]),
        svgEl("desc", { id: descId }, [
          `Sculta-Doc changed from ${m.fmtVal(m.sc0)} at v1.0 to ${m.fmtVal(m.sc1)} at ${endTag} (${m.deltaStr}). Chrome HTML reference moved from ${m.fmtVal(m.ch0)} to ${m.fmtVal(m.ch1)}.`
        ]),
        svgEl("line", { x1: xL, y1: 12, x2: xL, y2: 112, stroke: "#b8c9da", "stroke-width": 1 }),
        svgEl("line", { x1: xR, y1: 12, x2: xR, y2: 112, stroke: "#b8c9da", "stroke-width": 1 }),
        svgEl("line", {
          x1: xL,
          y1: yCh0.toFixed(1),
          x2: xR,
          y2: yCh1.toFixed(1),
          stroke: "#5a7491",
          "stroke-width": 1.4,
          "stroke-dasharray": "4 3"
        }),
        svgEl("line", {
          x1: xL,
          y1: ySc0.toFixed(1),
          x2: xR,
          y2: ySc1.toFixed(1),
          stroke: "#0b5f58",
          "stroke-width": 2.2
        }),
        svgEl("circle", { cx: xL, cy: yCh0.toFixed(1), r: 3, fill: "#f7fafc", stroke: "#5a7491", "stroke-width": 1.4 }),
        svgEl("circle", { cx: xR, cy: yCh1.toFixed(1), r: 3, fill: "#f7fafc", stroke: "#5a7491", "stroke-width": 1.4 }),
        svgEl("circle", { cx: xL, cy: ySc0.toFixed(1), r: 3.6, fill: "#0b5f58" }),
        svgEl("circle", { cx: xR, cy: ySc1.toFixed(1), r: 3.6, fill: "#0b5f58" }),
        svgEl("text", {
          class: "slope-val is-chrome",
          x: xL - 7,
          y: (leftLbl.ch + 3.5).toFixed(1),
          "text-anchor": "end"
        }, [m.fmtVal(m.ch0)]),
        svgEl("text", {
          class: "slope-val is-sculta",
          x: xL - 7,
          y: (leftLbl.sc + 3.5).toFixed(1),
          "text-anchor": "end"
        }, [m.fmtVal(m.sc0)]),
        svgEl("text", {
          class: "slope-val is-chrome",
          x: xR + 7,
          y: (rightLbl.ch + 3.5).toFixed(1),
          "text-anchor": "start"
        }, [m.fmtVal(m.ch1)]),
        svgEl("text", {
          class: "slope-val is-sculta",
          x: xR + 7,
          y: (rightLbl.sc + 3.5).toFixed(1),
          "text-anchor": "start"
        }, [m.fmtVal(m.sc1)]),
        svgEl("text", { class: "slope-period", x: xL, y: 127, "text-anchor": "middle" }, ["v1.0"]),
        svgEl("text", { class: "slope-period", x: xR, y: 127, "text-anchor": "middle" }, [endTag])
      ]
    );

    grid.appendChild(
      el("div", { class: "slope-card" }, [
        el("div", { class: "slope-card-head" }, [
          el("span", { class: "slope-card-title", text: m.title }),
          el("span", { class: deltaCls, text: m.deltaStr })
        ]),
        el("div", { class: "slope-card-dir", text: m.direction }),
        svg
      ])
    );
  }

  section.appendChild(grid);
  const ogSlopeNote =
    latest.blind_gate_basis === "mean_oracle_gated_blind_score"
      ? " Visual panel compares raw blind scores across all runs (including failed Headless Chrome runs) because v1.0 predated failure-penalized v2 scoring."
      : "";
  section.appendChild(
    el("p", {
      class: "axis-note slopegraph-note",
      text: `Sculta-Doc delta shown beside each title. Each metric shares one vertical axis across v1.0 and ${endTag} (scales differ across panels; Headless Chrome is plotted as a muted dashed reference).${ogSlopeNote} Source: gate1_panel_summary.json → ${latestPick.sourceFile}.`
    })
  );
  slot.appendChild(section);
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
    const maxRenderMs = Math.max(
      s.warm_p95_ms || 0,
      s.cold_p95_ms || 0,
      p.p95_ms || 0,
      c.pdf_p95_ms || 0,
      c.pdf_plus_png_p95_ms || 0,
      c.pdf_plus_png_p50_ms || 0
    );
    plates.appendChild(
      buildBarPlate(
        "Median Render Time (ms)",
        `n = ${sys.tasks_total} · lower is faster`,
        [
          {
            label: "Sculta-Doc (warm server)",
            value: s.warm_p50_ms,
            spread: { high: s.warm_p95_ms },
            display: `${fmt(s.warm_p50_ms, 2)} ms (p95 ${fmt(s.warm_p95_ms, 2)})`,
            tone: "pass"
          },
          {
            label: "Sculta-Doc (cold start)",
            value: s.cold_p50_ms,
            spread: { high: s.cold_p95_ms },
            display: `${fmt(s.cold_p50_ms, 2)} ms (p95 ${fmt(s.cold_p95_ms, 2)})`,
            tone: "active"
          },
          {
            label: "python-pptx (no preview)",
            value: p.p50_ms,
            spread: { high: p.p95_ms },
            display: `${fmt(p.p50_ms, 2)} ms (p95 ${fmt(p.p95_ms, 2)})`,
            tone: "iterate"
          },
          {
            label: "Headless Chrome (PDF only)",
            value: c.pdf_p50_ms,
            spread: { high: c.pdf_p95_ms },
            display: `${fmt(c.pdf_p50_ms, 2)} ms (p95 ${fmt(c.pdf_p95_ms, 2)})`,
            tone: "muted"
          },
          {
            label: "Headless Chrome (PDF + preview)",
            value: c.pdf_plus_png_p50_ms,
            spread: { high: c.pdf_plus_png_p95_ms },
            display: `${fmt(c.pdf_plus_png_p50_ms, 2)} ms (p95 ${fmt(c.pdf_plus_png_p95_ms, 2)})`,
            tone: "muted"
          }
        ],
        maxRenderMs,
        `${fmt(sys.ratios.warm_speedup_vs_chrome_pdf_plus_png, 1)}× faster than Headless Chrome PDF+PNG; ${fmt(sys.ratios.warm_speedup_vs_python_pptx, 1)}× faster than python-pptx. Whiskers show p95. Source: gate1_doc_20_report.json.`,
        `${fmt(maxRenderMs, 2)} ms`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Average Source Size (tokens)",
        `n = ${sys.tasks_total} · shorter is easier for agents`,
        [
          { label: "Sculta-Doc (@sculta/doc)", value: s.mean_source_tokens, display: `${fmt(s.mean_source_tokens, 1)} tok`, tone: "pass" },
          { label: "Headless Chrome (HTML + CSS)", value: c.mean_source_tokens, display: `${fmt(c.mean_source_tokens, 1)} tok`, tone: "muted" },
          { label: "python-pptx script", value: p.mean_source_tokens, display: `${fmt(p.mean_source_tokens, 1)} tok`, tone: "iterate" }
        ],
        p.mean_source_tokens,
        `${fmt(sys.ratios.html_to_sculta_source_token_ratio, 1)}× shorter than HTML/CSS; ${fmt(sys.ratios.pptx_to_sculta_source_token_ratio, 1)}× shorter than python-pptx. Source: gate1_doc_20_report.json.`,
        `${fmt(p.mean_source_tokens, 1)} tok`
      )
    );

    const maxRssMb = Math.max(
      s.max_peak_rss_mb || 0,
      c.max_peak_rss_mb || 0,
      p.max_peak_rss_mb || 0,
      c.median_peak_rss_mb || 0
    );
    plates.appendChild(
      buildBarPlate(
        "Median Peak Memory (MB)",
        `n = ${sys.tasks_total} · lower is lighter`,
        [
          {
            label: "Sculta-Doc",
            value: s.median_peak_rss_mb,
            spread: { high: s.max_peak_rss_mb },
            display: `${fmt(s.median_peak_rss_mb, 1)} MB (max ${fmt(s.max_peak_rss_mb, 1)})`,
            tone: "pass"
          },
          {
            label: "Headless Chrome",
            value: c.median_peak_rss_mb,
            spread: { high: c.max_peak_rss_mb },
            display: `${fmt(c.median_peak_rss_mb, 1)} MB (max ${fmt(c.max_peak_rss_mb, 1)})`,
            tone: "muted"
          },
          {
            label: "python-pptx",
            value: p.median_peak_rss_mb,
            spread: { high: p.max_peak_rss_mb },
            display: `${fmt(p.median_peak_rss_mb, 1)} MB (max ${fmt(p.max_peak_rss_mb, 1)})`,
            tone: "iterate"
          }
        ],
        maxRssMb,
        `Highest memory seen: Sculta-Doc ${fmt(s.max_peak_rss_mb, 1)} MB vs Headless Chrome ${fmt(c.max_peak_rss_mb, 1)} MB. Whiskers show peak max. Source: gate1_doc_20_report.json.`,
        `${fmt(maxRssMb, 1)} MB`
      )
    );

    plates.appendChild(
      buildBarPlate(
        "Disk Size (MB)",
        "app / browser install",
        [
          { label: "Sculta-Doc single binary", value: s.disk_mb, display: `${fmt(s.disk_mb, 1)} MB`, tone: "pass" },
          { label: "Google Chrome binary", value: c.disk_mb, display: `${fmt(c.disk_mb, 1)} MB`, tone: "muted" },
          { label: "python-pptx package*", value: p.disk_mb, display: `${fmt(p.disk_mb, 1)} MB`, tone: "iterate" }
        ],
        c.disk_mb,
        "*Includes Python environment; Sculta-Doc bundles Typst, fonts, and preview renderer. Source: gate1_doc_20_report.json.",
        `${fmt(c.disk_mb, 1)} MB`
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
    envNote.textContent = `Measured on ${env.system} ${env.machine} · Python ${env.python} · ${env.warm_runs_per_task} warm runs and ${env.baseline_runs_per_task} baseline runs per task. Standalone sculta-doc bench: ${fmt(sysObj.sculta_doc_bench.warm_p50_ms, 2)} ms median (${sysObj.sculta_doc_bench.internal_passed}/${sysObj.sculta_doc_bench.tasks_total} clean).`;
  }
}

function initQuickstartSwitcher() {
  const btns = Array.from(document.querySelectorAll(".filter-btn[data-qs-tool]"));
  const paneDoc = document.getElementById("qs-pane-doc");
  const pane2d = document.getElementById("qs-pane-2d");
  const subtitle = document.getElementById("qs-subtitle");
  if (!btns.length || !paneDoc || !pane2d) return;

  function select(tool) {
    const is2d = tool === "2d";
    paneDoc.hidden = is2d;
    pane2d.hidden = !is2d;
    btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.qsTool === (is2d ? "2d" : "doc") ? "true" : "false"));
    if (subtitle) {
      subtitle.textContent = is2d
        ? "Constraint-driven diagrams, floor plans, wireframes, and 2D CAD with DXF export (requires Rust 1.92+ or nix develop). Bundled OFL fonts and strict rollback built in."
        : "Works from your terminal or attached to an AI agent (requires Rust 1.92+ or nix develop). Bundled open fonts and strict layout checks are built in.";
    }
  }

  btns.forEach((btn) => {
    btn.addEventListener("click", () => select(btn.dataset.qsTool));
  });
  select("doc");
}

function hydrateGate2Tab(data) {
  const verdictSlot = document.getElementById("gate2-verdict-slot");
  const plates = document.getElementById("gate2-plates");
  const tbody = document.getElementById("gate2-pack-tbody");
  const envNote = document.getElementById("gate2-env-note");
  const b = (data && data.benchmarks) || {};
  const g2 = b.gate2_systems;
  const deferral = (g2 && g2.live_agent_panel_deferral) || b.gate2_live_panel_deferral || {};
  const deferralStatus = deferral.status || "PENDING — Quota-Gated";
  const deferralDisplay = deferral.display_note || deferralStatus;

  if (!g2 || !g2.summary || !g2.summary.sculta_2d) {
    if (verdictSlot) {
      verdictSlot.textContent = "";
      verdictSlot.appendChild(
        el("div", { class: "bench-callout active" }, [
          el("div", {}, [
            el("h3", { text: "Gate 2 Systems Benchmark: Report unavailable" }),
            el("p", {
              text: `No validated gate2_2d_25_report.json snapshot is bundled in this build. Live multi-provider agent panel is pending (${deferralDisplay}).`
            })
          ]),
          el("div", { class: "callout-stamps" }, [
            el("span", { class: "stamp stamp-queued", text: "Report unavailable" }),
            el("span", { class: "stamp stamp-iterate", text: `Live Panel: ${deferralStatus}` })
          ])
        ])
      );
    }
    if (plates) plates.textContent = "";
    if (tbody) tbody.textContent = "";
    if (envNote) envNote.textContent = "Run `make bench-gate2` and `make sync-site` to populate Gate 2 systems metrics.";
    return;
  }

  const s = g2.summary;
  const s2d = s.sculta_2d;
  const raw = s.raw_svg || {};
  const d2 = s.d2 || {};
  const dot = s.dot || {};
  const ez = s.python_ezdxf || {};
  const ratios = s.ratios || {};
  const status = String(g2.systems_gate_status || "INCOMPLETE");
  const total = Number(s.tasks_total) || 25;
  const oraclePassed = Number(s2d.oracle_passed) || 0;
  const defectPct = total > 0 ? ((total - oraclePassed) / total) * 100 : 0;

  if (verdictSlot) {
    verdictSlot.textContent = "";
    const calloutCls = status === "PASS" ? "bench-callout pass" : (status === "FAIL" ? "bench-callout iterate" : "bench-callout active");
    const sysStampCls = status === "PASS" ? "stamp stamp-pass" : (status === "FAIL" ? "stamp stamp-iterate" : "stamp stamp-active");
    const pNode = el("p", {}, [
      `${oraclePassed}/${total} independent usvg/resvg SVG checks (${fmt(defectPct, 1)}% defects), ${s2d.dxf_passed ?? "—"}/${s2d.dxf_total ?? "—"} ezdxf R2010 DXF audits, ${s2d.sidecar_passed ?? "—"}/${total} .sculta-meta.json sidecars, ${fmt(s2d.warm_p50_ms, 2)} ms warm p50. Live multi-provider agent panel is pending (${deferralDisplay})`,
      deferral.runbook_url ? " — " : "",
      deferral.runbook_url
        ? el("a", { href: deferral.runbook_url, target: "_blank", rel: "noopener noreferrer", text: "GATE2_CERTIFICATION.md" })
        : null,
      "."
    ]);
    verdictSlot.appendChild(
      el("div", { class: calloutCls }, [
        el("div", {}, [
          el("h3", { text: `Gate 2 Systems Benchmark (${total} tasks): ${status}` }),
          pNode
        ]),
        el("div", { class: "callout-stamps" }, [
          el("span", { class: sysStampCls, text: `Systems: ${status}` }),
          el("span", { class: "stamp stamp-iterate", text: `Live Panel: ${deferralStatus}` })
        ])
      ])
    );
  }

  if (plates) {
    plates.textContent = "";
    const latencyRows = [
      {
        label: "Sculta-2D (warm server, n = 25)",
        value: s2d.warm_p50_ms,
        spread: { high: s2d.warm_p95_ms },
        display: `${fmt(s2d.warm_p50_ms, 2)} ms (p95 ${fmt(s2d.warm_p95_ms, 2)})`,
        tone: "pass"
      },
      {
        label: "Sculta-2D (cold start, n = 25)",
        value: s2d.cold_p50_ms,
        spread: { high: s2d.cold_p95_ms },
        display: `${fmt(s2d.cold_p50_ms, 2)} ms (p95 ${fmt(s2d.cold_p95_ms, 2)})`,
        tone: "active"
      }
    ];
    if (raw.render_p50_ms !== undefined) {
      latencyRows.push({
        label: "Raw SVG (resvg, n = 25)",
        value: raw.render_p50_ms,
        spread: { high: raw.render_p95_ms },
        display: `${fmt(raw.render_p50_ms, 2)} ms (p95 ${fmt(raw.render_p95_ms, 2)})`,
        tone: "muted"
      });
    }
    if (d2.svg_plus_png_p50_ms !== undefined) {
      latencyRows.push({
        label: "D2 (SVG+PNG, n = 16)",
        value: d2.svg_plus_png_p50_ms,
        spread: { high: d2.svg_plus_png_p95_ms },
        display: `${fmt(d2.svg_plus_png_p50_ms, 2)} ms (p95 ${fmt(d2.svg_plus_png_p95_ms, 2)})`,
        tone: "muted"
      });
    }
    if (dot.svg_plus_png_p50_ms !== undefined) {
      latencyRows.push({
        label: "Graphviz dot (SVG+PNG, n = 12)",
        value: dot.svg_plus_png_p50_ms,
        spread: { high: dot.svg_plus_png_p95_ms },
        display: `${fmt(dot.svg_plus_png_p50_ms, 2)} ms (p95 ${fmt(dot.svg_plus_png_p95_ms, 2)})`,
        tone: "muted"
      });
    }
    if (ez.p50_ms !== undefined) {
      latencyRows.push({
        label: "Python ezdxf (DXF-only, n = 4)",
        value: ez.p50_ms,
        spread: { high: ez.p95_ms },
        display: `${fmt(ez.p50_ms, 2)} ms (p95 ${fmt(ez.p95_ms, 2)})`,
        tone: "iterate"
      });
    }
    const maxLat = Math.max(...latencyRows.map((r) => Math.max(Number(r.value) || 0, Number(r.spread && r.spread.high) || 0)), 1);
    plates.appendChild(
      buildBarPlate(
        "Render & Lint Latency (ms)",
        "same task subsets per tool · lower is faster",
        latencyRows,
        maxLat,
        `Matched warm speedups: ${fmt(ratios.warm_speedup_vs_raw_svg_png, 2)}× vs Raw SVG, ${fmt(ratios.warm_speedup_vs_d2_svg_plus_png, 2)}× vs D2, ${fmt(ratios.warm_speedup_vs_dot_svg_plus_png, 2)}× vs Graphviz dot, ${fmt(ratios.warm_speedup_vs_python_ezdxf, 2)}× vs ezdxf. Sculta-2D CAD timings include SVG+PNG+DXF + 3 sidecars (ezdxf emits DXF only). Whiskers show p95.`,
        `${fmt(maxLat, 2)} ms`
      )
    );

    const tokRows = [];
    if (d2.mean_source_tokens !== undefined) {
      tokRows.push({ label: "D2 (n = 16 diagram tasks)", value: d2.mean_source_tokens, display: `${fmt(d2.mean_source_tokens, 1)} tok`, tone: "muted" });
    }
    tokRows.push({ label: "Sculta-2D (n = 25, all 5 packs)", value: s2d.mean_source_tokens, display: `${fmt(s2d.mean_source_tokens, 1)} tok`, tone: "pass" });
    if (dot.mean_source_tokens !== undefined) {
      tokRows.push({ label: "Graphviz dot (n = 12)", value: dot.mean_source_tokens, display: `${fmt(dot.mean_source_tokens, 1)} tok`, tone: "muted" });
    }
    if (ez.mean_source_tokens !== undefined) {
      tokRows.push({ label: "Python ezdxf (n = 4 CAD)", value: ez.mean_source_tokens, display: `${fmt(ez.mean_source_tokens, 1)} tok`, tone: "iterate" });
    }
    if (raw.mean_source_tokens !== undefined) {
      tokRows.push({ label: "Raw SVG (n = 25)", value: raw.mean_source_tokens, display: `${fmt(raw.mean_source_tokens, 1)} tok`, tone: "muted" });
    }
    const maxTok = Math.max(...tokRows.map((r) => Number(r.value) || 0), 1);
    plates.appendChild(
      buildBarPlate(
        "Average Source Size (tokens)",
        "fixture source · shorter is easier for agents",
        tokRows,
        maxTok,
        `Matched ratios: ${fmt(ratios.raw_svg_to_sculta_source_token_ratio, 2)}× shorter than raw SVG, ${fmt(ratios.ezdxf_to_sculta_source_token_ratio, 2)}× shorter than ezdxf, ${fmt(ratios.dot_to_sculta_source_token_ratio, 2)}× shorter than dot; D2 is ${fmt(ratios.d2_to_sculta_source_token_ratio, 2)}× on its 16 diagram tasks (excludes plan & cad2d).`,
        `${fmt(maxTok, 1)} tok`
      )
    );

    const rssRows = [
      { label: "Sculta-2D", value: s2d.median_peak_rss_mb, spread: { high: s2d.max_peak_rss_mb }, display: `${fmt(s2d.median_peak_rss_mb, 1)} MB (max ${fmt(s2d.max_peak_rss_mb, 1)})`, tone: "pass" }
    ];
    if (raw.median_peak_rss_mb !== undefined) {
      rssRows.push({ label: "Raw SVG (resvg)", value: raw.median_peak_rss_mb, spread: { high: raw.max_peak_rss_mb }, display: `${fmt(raw.median_peak_rss_mb, 1)} MB (max ${fmt(raw.max_peak_rss_mb, 1)})`, tone: "muted" });
    }
    if (dot.median_peak_rss_mb !== undefined) {
      rssRows.push({ label: "Graphviz dot", value: dot.median_peak_rss_mb, spread: { high: dot.max_peak_rss_mb }, display: `${fmt(dot.median_peak_rss_mb, 1)} MB (max ${fmt(dot.max_peak_rss_mb, 1)})`, tone: "muted" });
    }
    if (d2.median_peak_rss_mb !== undefined) {
      rssRows.push({ label: "D2", value: d2.median_peak_rss_mb, spread: { high: d2.max_peak_rss_mb }, display: `${fmt(d2.median_peak_rss_mb, 1)} MB (max ${fmt(d2.max_peak_rss_mb, 1)})`, tone: "muted" });
    }
    if (ez.median_peak_rss_mb !== undefined) {
      rssRows.push({ label: "Python ezdxf", value: ez.median_peak_rss_mb, spread: { high: ez.max_peak_rss_mb }, display: `${fmt(ez.median_peak_rss_mb, 1)} MB (max ${fmt(ez.max_peak_rss_mb, 1)})`, tone: "iterate" });
    }
    const maxRss = Math.max(...rssRows.map((r) => Math.max(Number(r.value) || 0, Number(r.spread && r.spread.high) || 0)), 1);
    plates.appendChild(
      buildBarPlate(
        "Median Peak Memory (MB)",
        "lower is lighter",
        rssRows,
        maxRss,
        `Peak memory across completed runs (whiskers show max observed). Source: gate2_2d_25_report.json.`,
        `${fmt(maxRss, 1)} MB`
      )
    );

    const diskRows = [
      { label: "Sculta-2D single binary", value: s2d.disk_mb, display: `${fmt(s2d.disk_mb, 2)} MB`, tone: "pass" }
    ];
    if (raw.disk_mb !== undefined) {
      diskRows.push({ label: "resvg binary", value: raw.disk_mb, display: `${fmt(raw.disk_mb, 2)} MB`, tone: "muted" });
    }
    if (dot.disk_mb !== undefined) {
      diskRows.push({ label: "Graphviz dot binary*", value: dot.disk_mb, display: `${fmt(dot.disk_mb, 2)} MB`, tone: "muted" });
    }
    if (ez.disk_mb !== undefined) {
      diskRows.push({ label: "Python + ezdxf pkg", value: ez.disk_mb, display: `${fmt(ez.disk_mb, 2)} MB`, tone: "iterate" });
    }
    if (d2.disk_mb !== undefined) {
      diskRows.push({ label: "D2 binary", value: d2.disk_mb, display: `${fmt(d2.disk_mb, 2)} MB`, tone: "muted" });
    }
    const maxDisk = Math.max(...diskRows.map((r) => Number(r.value) || 0), 1);
    plates.appendChild(
      buildBarPlate(
        "Binary / Package Footprint (MB)",
        "executable + package dir",
        diskRows,
        maxDisk,
        `*dot dynamically links external Pango/Cairo/Graphviz shared libraries. Sculta-2D prompt budget: ${s.mcp_schema_tokens ?? 515} MCP tokens, ${s.grammar_raw_tokens ?? 182} raw / ${s.grammar_json_tokens ?? 227} JSON grammar tokens.`,
        `${fmt(maxDisk, 2)} MB`
      )
    );
  }

  if (tbody && Array.isArray(g2.per_pack)) {
    tbody.textContent = "";
    for (const p of g2.per_pack) {
      const n = p.tasks;
      const dxfText = p.sculta_2d_dxf_total > 0 ? `${p.sculta_2d_dxf_ok}/${p.sculta_2d_dxf_total}` : "—";
      const d2Text = p.d2_applicable > 0 ? `${p.d2_oracle_ok}/${p.d2_applicable}` : "—";
      const dotText = p.dot_applicable > 0 ? `${p.dot_oracle_ok}/${p.dot_applicable}` : "—";
      const ezText = p.python_ezdxf_applicable > 0 ? `${p.python_ezdxf_oracle_ok}/${p.python_ezdxf_applicable}` : "—";
      tbody.appendChild(
        el("tr", {}, [
          el("td", { text: p.pack }),
          el("td", { class: "num", text: String(n) }),
          el("td", { class: "num", text: p.sculta_warm_med_ms !== null && p.sculta_warm_med_ms !== undefined ? `${fmt(p.sculta_warm_med_ms, 2)} ms` : "—" }),
          el("td", { class: "num", text: p.sculta_cold_med_ms !== null && p.sculta_cold_med_ms !== undefined ? `${fmt(p.sculta_cold_med_ms, 2)} ms` : "—" }),
          el("td", { class: "num", text: p.sculta_mean_source_tokens !== null && p.sculta_mean_source_tokens !== undefined ? fmt(p.sculta_mean_source_tokens, 1) : "—" }),
          el("td", { class: "num", text: `${p.sculta_2d_oracle_ok}/${n} · ${p.sculta_2d_sidecar_ok}/${n}` }),
          el("td", { class: "num", text: dxfText }),
          el("td", { class: "num", text: `${p.raw_svg_oracle_ok}/${n} / ${d2Text} / ${dotText} / ${ezText}` })
        ])
      );
    }
  }

  if (envNote) {
    const env = g2.environment || {};
    const tv = g2.tool_versions || s.tool_versions || {};
    const dotVer = tv.graphviz_dot ? String(tv.graphviz_dot).replace(/^dot\s*-\s*/i, "") : "graphviz";
    const slowest = g2.slowest_task;
    const slowestNote =
      slowest && slowest.id && Number.isFinite(Number(slowest.warm_p50_ms))
        ? ` Slowest single task: ${slowest.id} (${fmt(slowest.warm_p50_ms, 2)} ms warm p50)${slowest.theme === "blueprint" ? "; blueprint-themed tasks render roughly 2× slower than clean-light" : ""}.`
        : "";
    envNote.textContent = `Measured on ${env.system || "Darwin"} ${env.machine || "arm64"} · ${env.warm_runs_per_task || 5} warm / ${env.baseline_runs_per_task || 3} baseline runs per task. Pinned tools: ${tv.sculta_2d || "sculta-2d"}, usvg/resvg ${tv.resvg || "0.51.0"}, ezdxf ${tv.ezdxf || "1.4.4"}, D2 ${tv.d2 || "v0.9.0"}, ${dotVer}.${slowestNote} Source: gate2_2d_25_report.json (bundled in data/status.json).`;
  }
  syncScrollableTables();
}

function hydrateAnchorTab(data) {
  const anc = data.benchmarks.original_sculta_vs_blender;
  const plates = document.getElementById("anchor-plates");
  if (plates) {
    plates.textContent = "";
    plates.appendChild(
      buildBarPlate(
        "Cold-Start Time (ms)",
        "8-model cold-start suite · lower is faster",
        [
          { label: "Original sculta", value: anc.cold_eval_ms.sculta, display: `${fmt(anc.cold_eval_ms.sculta, 1)} ms`, tone: "pass" },
          { label: "Blender 5.3", value: anc.cold_eval_ms.baseline, display: `${fmt(anc.cold_eval_ms.baseline, 1)} ms` }
        ],
        anc.cold_eval_ms.baseline,
        `${fmt(anc.cold_eval_ms.ratio, 1)}× faster from launch to result. Source: wrong-nebula/sculta.`,
        `${fmt(anc.cold_eval_ms.baseline, 1)} ms`
      )
    );
    plates.appendChild(
      buildBarPlate(
        "Verified Pass Rate (%)",
        "67 paired trials · higher is better",
        [
          {
            label: "Original sculta (range)",
            value: anc.pass_rate_pct.sculta_low,
            spread: { low: anc.pass_rate_pct.sculta_low, high: anc.pass_rate_pct.sculta_high },
            display: `${fmt(anc.pass_rate_pct.sculta_low, 1)}–${fmt(anc.pass_rate_pct.sculta_high, 1)}%`,
            tone: "pass"
          },
          { label: "Blender 5.3", value: anc.pass_rate_pct.baseline, display: `${fmt(anc.pass_rate_pct.baseline, 1)}%`, tone: "muted" }
        ],
        100,
        `+${fmt(anc.pass_rate_pct.delta_pp, 1)} percentage points higher at the lower bound. Whisker spans reported ${fmt(anc.pass_rate_pct.sculta_low, 1)}–${fmt(anc.pass_rate_pct.sculta_high, 1)}% range. Source: wrong-nebula/sculta.`,
        "100%"
      )
    );
    plates.appendChild(
      buildBarPlate(
        "Peak Memory (MB)",
        "8-model cold-start suite · lower is lighter",
        [
          {
            label: "Original sculta (range)",
            value: anc.peak_rss_mb.sculta_low,
            spread: { low: anc.peak_rss_mb.sculta_low, high: anc.peak_rss_mb.sculta_high },
            display: `${fmt(anc.peak_rss_mb.sculta_low, 1)}–${fmt(anc.peak_rss_mb.sculta_high, 1)} MB`,
            tone: "pass"
          },
          { label: "Blender 5.3", value: anc.peak_rss_mb.baseline, display: `${fmt(anc.peak_rss_mb.baseline, 0)} MB`, tone: "muted" }
        ],
        anc.peak_rss_mb.baseline,
        `Whisker spans reported ${fmt(anc.peak_rss_mb.sculta_low, 1)}–${fmt(anc.peak_rss_mb.sculta_high, 1)} MB range. Source: wrong-nebula/sculta.`,
        `${fmt(anc.peak_rss_mb.baseline, 0)} MB`
      )
    );
    plates.appendChild(
      buildBarPlate(
        "Binary / Install Size (MB)",
        "lower is smaller",
        [
          { label: "Original sculta", value: anc.binary_mb.sculta, display: `${fmt(anc.binary_mb.sculta, 1)} MB`, tone: "pass" },
          { label: "Blender 5.3", value: anc.binary_mb.baseline, display: `${fmt(anc.binary_mb.baseline, 0)} MB`, tone: "muted" }
        ],
        anc.binary_mb.baseline,
        `${Math.round(anc.binary_mb.baseline / anc.binary_mb.sculta)}× smaller download footprint. Source: wrong-nebula/sculta.`,
        `${fmt(anc.binary_mb.baseline, 0)} MB`
      )
    );
  }

  const tbody = document.getElementById("anchor-tbody");
  if (tbody) {
    tbody.textContent = "";
    const rows = [
      ["Cold-start time", `${fmt(anc.cold_eval_ms.sculta, 1)} ms`, `${fmt(anc.cold_eval_ms.baseline, 1)} ms`, `${fmt(anc.cold_eval_ms.ratio, 1)}× faster`],
      ["Verified pass rate", `${fmt(anc.pass_rate_pct.sculta_low, 1)}–${fmt(anc.pass_rate_pct.sculta_high, 0)}%`, `${fmt(anc.pass_rate_pct.baseline, 1)}%`, `+${fmt(anc.pass_rate_pct.delta_pp, 1)} pp`],
      ["Tokens written", "1.00× baseline", `${fmt(anc.completion_tokens_ratio, 2)}× higher`, `${fmt(anc.completion_tokens_ratio, 2)}× fewer`],
      ["Peak memory", `${fmt(anc.peak_rss_mb.sculta_low, 1)}–${fmt(anc.peak_rss_mb.sculta_high, 1)} MB`, `${fmt(anc.peak_rss_mb.baseline, 0)} MB`, "16–37× lighter"],
      ["Download size", `${fmt(anc.binary_mb.sculta, 1)} MB`, `${fmt(anc.binary_mb.baseline, 0)} MB`, "561× smaller"],
      ["Tool prompt size", `${anc.mcp_schema_tokens} tokens`, "Unbounded script", "<1,000 cap"]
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

  const qualityBody = document.getElementById("quality-layers-tbody");
  if (qualityBody && Array.isArray(proto.quality_layers)) {
    qualityBody.textContent = "";
    for (const q of proto.quality_layers) {
      qualityBody.appendChild(
        el("tr", {}, [
          el("td", { class: "mono", text: q.layer }),
          el("td", { text: q.role }),
          el("td", { text: q.enforcement }),
          el("td", { text: q.examples })
        ])
      );
    }
  }
}

function hydrateLoweringMap(data) {
  const lm = data.language_map;
  if (!lm || !Array.isArray(lm.lowerings)) return;

  const wp = data.whitepaper || {};
  const wpLink = document.getElementById("wp-plan-link");
  if (wpLink && (wp.url || wp.plan_url)) wpLink.setAttribute("href", wp.url || wp.plan_url);
  const lmLink = document.getElementById("lm-json-link");
  if (lmLink && wp.language_map_url) lmLink.setAttribute("href", wp.language_map_url);

  const s = lm.summary || {};
  const summarySub = document.getElementById("lowering-summary-sub");
  if (summarySub) {
    summarySub.textContent = `${s.languages_total || 0} languages · ${s.sculta_lowerings || 0} Sculta · ${s.baseline_lowerings || 0} baselines · ${s.narrow_waists_count || 0} waists · ${s.boundaries_count || 0} boundaries`;
  }

  const filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-map-filter]"));
  const allLowerings = lm.lowerings;
  const counts = {
    all: allLowerings.length,
    built: allLowerings.filter((l) => l.status === "built").length,
    planned: allLowerings.filter((l) => l.status === "planned").length,
    baseline: allLowerings.filter((l) => l.status === "baseline").length
  };
  const labels = {
    all: `All Paths (${counts.all})`,
    built: `Built (${counts.built})`,
    planned: `Notional (${counts.planned})`,
    baseline: `Baselines (${counts.baseline})`
  };
  filterBtns.forEach((btn) => {
    const k = btn.dataset.mapFilter;
    if (labels[k]) btn.textContent = labels[k];
  });

  const SYNTAX_LABELS = {
    regular: "Regular",
    cfg: "CFG",
    cfg_extended: "CFG (extended)",
    turing_complete_syntax: "Macro / Turing-complete syntax"
  };
  const SEMANTICS_LABELS = {
    ground_data: "Static data",
    total_bounded: "Bounded (always halts)",
    declarative_relational: "Declarative",
    turing_complete_contained: "Contained Turing",
    turing_complete: "Unbounded Turing"
  };
  const EXPOSURE_LABELS = {
    high: "High",
    medium: "Medium",
    low: "Low",
    none: "None"
  };
  const IR_LABELS = {
    typst_frame_ir: "Typst Frame IR",
    sculta_scene2d: "Scene2D IR",
    sculta_route_graph: "Route Graph IR",
    polyhedral_brep_ir: "Polyhedral B-Rep IR",
    canonical_3d_scene_ir: "3D Scene IR",
    sculta_eda_netlist_ir: "EDA Netlist IR",
    sculta_eda_board_ir: "EDA Board IR",
    sculta_img_dag_ir: "Image DAG IR",
    sculta_dsp_graph_ir: "DSP Graph IR",
    sculta_relational_slice_ir: "Relational Slice IR",
    blitz_taffy_layout_ir: "HTML/CSS Layout IR",
    raw_html_css: "HTML / CSS"
  };
  const TARGET_LABELS = {
    pdf: "PDF",
    svg: "SVG",
    png: "PNG",
    dxf: "DXF (R2010)",
    pptx: "PPTX",
    glb: "GLB",
    step_stl_3mf: "STEP / STL / 3MF",
    kicad_sexpr: "KiCad",
    gerber_excellon: "Gerber / Excellon",
    spice_netlist: "SPICE",
    mp4_webm_gif: "MP4 / WebM / GIF",
    lottie_json: "Lottie JSON",
    interactive_chart_bundle: "Interactive Chart",
    webp_exr_ktx2: "WebP / EXR / KTX2",
    wav_flac_ogg: "WAV / FLAC / OGG",
    solved_camera_json: "Camera JSON",
    csv_parquet: "CSV / Parquet",
    static_web_bundle: "Static Web Bundle"
  };
  const formatSyntax = (v) => SYNTAX_LABELS[v] || v || "—";
  const formatSemantics = (v) => SEMANTICS_LABELS[v] || v || "—";
  const formatExposure = (v) => EXPOSURE_LABELS[v] || v || "—";
  const formatIr = (v) => IR_LABELS[v] || v || "—";
  const formatTarget = (v) => TARGET_LABELS[v] || v || "—";

  const tbody = document.getElementById("lowering-tbody");
  const detailEl = document.getElementById("lowering-detail");
  let activeFilter = "all";
  let selectedId = allLowerings[0] ? allLowerings[0].id : null;

  function statusMeta(st) {
    if (st === "built") return { text: "Built", cls: "stamp stamp-done" };
    if (st === "planned") return { text: "Notional", cls: "stamp stamp-notional" };
    return { text: "Baseline", cls: "stamp stamp-queued" };
  }

  function formatTier(tier) {
    if (!tier) return "—";
    if (tier === "baseline_legacy") return "Baseline";
    return tier.replace("tier_1_5", "Tier 1.5").replace("tier_", "Tier ");
  }

  function renderDetail(item) {
    if (!detailEl) return;
    detailEl.textContent = "";
    if (!item) {
      detailEl.appendChild(
        el("p", {
          class: "lowering-detail-empty",
          text: "No lowering paths match the active filter."
        })
      );
      return;
    }

    const sm = statusMeta(item.status);
    const metaItems = [
      el("div", {}, [
        el("dt", { text: "Tool & Tier" }),
        el("dd", { class: "mono", text: `${item.tool} · ${formatTier(item.tier)}` })
      ]),
      el("div", {}, [
        el("dt", { text: "Model Familiarity & Class" }),
        el("dd", {
          text: `${formatExposure(item.from_exposure)} familiarity · ${formatSyntax(item.from_syntax)} × ${formatSemantics(item.from_semantics)}`
        })
      ]),
      el("div", {}, [
        el("dt", { text: "Through IRs / Sidecar" }),
        el("dd", {
          text: `${(item.through_irs && item.through_irs.length) ? item.through_irs.map(formatIr).join(" → ") : "direct (no IR)"}${item.sidecar ? " + .sculta-meta.json" : ""}`
        })
      ]),
      el("div", {}, [
        el("dt", { text: "Target Formats" }),
        el("dd", { text: (item.target_names && item.target_names.length) ? item.target_names.join(" · ") : (item.to || []).map(formatTarget).join(", ") })
      ])
    ];

    const blocks = [
      el("div", { class: "lowering-detail-head" }, [
        el("div", {}, [
          el("h3", { class: "lowering-detail-title", text: item.label }),
          el("p", { class: "lowering-detail-sub", text: item.from_name || item.from })
        ]),
        el("span", { class: sm.cls, text: sm.text })
      ]),
      el("dl", { class: "lowering-detail-grid" }, metaItems),
      el("p", { class: "lowering-detail-body" }, [
        el("strong", { text: "What the solver adds: " }),
        item.solver_value_add || "—"
      ])
    ];

    if (item.external_oracle && item.external_oracle.verifier) {
      blocks.push(
        el("p", { class: "lowering-detail-body" }, [
          el("strong", { text: "External verifier (" }),
          el("code", { text: formatTarget(item.external_oracle.target) }),
          el("strong", { text: "): " }),
          item.external_oracle.verifier
        ])
      );
    }

    if (Array.isArray(item.replaces_baselines) && item.replaces_baselines.length) {
      blocks.push(
        el("p", { class: "lowering-detail-body" }, [
          el("strong", { text: "Replaces legacy baselines: " }),
          el("span", { class: "mono", text: item.replaces_baselines.join(", ") })
        ])
      );
    }

    if (Array.isArray(item.from_containment) && item.from_containment.length) {
      blocks.push(
        el("div", { class: "lowering-containment" }, [
          el("h4", { text: "Declared Host Containment Controls" }),
          el("ul", { class: "spec-list" }, item.from_containment.map((c) => el("li", { text: c })))
        ])
      );
    }

    blocks.forEach((b) => detailEl.appendChild(b));
  }

  function renderTable() {
    if (!tbody) return;
    const rows = activeFilter === "all"
      ? allLowerings
      : allLowerings.filter((l) => l.status === activeFilter);
    if (!rows.some((r) => r.id === selectedId)) {
      selectedId = rows[0] ? rows[0].id : null;
    }

    tbody.textContent = "";
    rows.forEach((item) => {
      const selected = item.id === selectedId;
      const sm = statusMeta(item.status);
      const irText = item.lints_attached_at
        ? formatIr(item.lints_attached_at)
        : ((item.through_irs && item.through_irs.length) ? item.through_irs.map(formatIr).join(" → ") : "—");
      const targetsText = Array.isArray(item.to) ? item.to.map(formatTarget).join(", ") : "—";
      const oracleText = item.external_oracle
        ? formatTarget(item.external_oracle.target)
        : "none (baseline)";

      const pickBtn = el(
        "button",
        {
          class: "lowering-pick-btn",
          type: "button",
          "aria-pressed": selected ? "true" : "false",
          "aria-controls": "lowering-detail",
          "data-lowering-id": item.id
        },
        [
          el("span", { class: "lowering-cell-main", text: item.label }),
          el("span", { class: "lowering-cell-sub mono", "aria-hidden": "true", text: `${item.tool} · ${formatTier(item.tier)}` })
        ]
      );

      const tr = el(
        "tr",
        {
          class: selected ? "lowering-row is-selected" : "lowering-row",
          "data-lowering-id": item.id
        },
        [
          el("td", {}, [pickBtn]),
          el("td", {}, [
            el("div", { text: item.from_name || item.from }),
            el("div", { class: "lowering-cell-sub", text: `${formatExposure(item.from_exposure)} familiarity` })
          ]),
          el("td", { class: "lowering-cell-class", text: `${formatSyntax(item.from_syntax)} × ${formatSemantics(item.from_semantics)}` }),
          el("td", { text: irText }),
          el("td", { text: targetsText }),
          el("td", { text: oracleText }),
          el("td", {}, [el("span", { class: sm.cls, text: sm.text })])
        ]
      );

      const select = (restoreFocus) => {
        selectedId = item.id;
        renderTable();
        const statusAnnouncer = document.getElementById("lowering-status");
        if (statusAnnouncer) {
          statusAnnouncer.textContent = `Selected ${item.label} (${item.status}).`;
        }
        if (restoreFocus) {
          const refreshed = tbody.querySelector(`.lowering-pick-btn[data-lowering-id="${item.id}"]`);
          if (refreshed) refreshed.focus();
        }
      };
      pickBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        select(true);
      });
      tr.addEventListener("click", () => select(true));
      tbody.appendChild(tr);
    });

    const chosen = rows.find((r) => r.id === selectedId) || null;
    renderDetail(chosen);
    syncScrollableTables();
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.mapFilter || "all";
      filterBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      renderTable();
    });
  });

  const waistsList = document.getElementById("narrow-waists-list");
  const waistsSub = document.getElementById("narrow-waists-sub");
  if (waistsList && Array.isArray(lm.narrow_waists)) {
    if (waistsSub) waistsSub.textContent = `${lm.narrow_waists.length} convergence IRs`;
    waistsList.textContent = "";
    lm.narrow_waists.forEach((nw) => {
      const fanOutText = nw.fan_out === 0 ? "sidecar handoff (out-of-band)" : `${nw.fan_out} out`;
      const lintCount = Array.isArray(nw.lint_layers) ? nw.lint_layers.length : 0;
      waistsList.appendChild(
        el("div", { class: "registry-item" }, [
          el("div", { class: "registry-item-head" }, [
            el("strong", { text: nw.name }),
            el("span", { class: "mono registry-stat", text: `${nw.fan_in} in · ${fanOutText}` })
          ]),
          el("p", { text: nw.description }),
          el("div", { class: "registry-meta mono", text: `${nw.kind} · ${lintCount} lint codes` })
        ])
      );
    });
  }

  const boundsList = document.getElementById("boundaries-list");
  const boundsSub = document.getElementById("boundaries-sub");
  if (boundsList && Array.isArray(lm.ecosystem_boundaries)) {
    if (boundsSub) boundsSub.textContent = `${lm.ecosystem_boundaries.length} non-sculta handoffs`;
    boundsList.textContent = "";
    lm.ecosystem_boundaries.forEach((b) => {
      boundsList.appendChild(
        el("div", { class: "registry-item" }, [
          el("div", { class: "registry-item-head" }, [
            el("strong", { text: b.domain }),
            el("span", { class: "stamp stamp-queued", text: b.hand_off_to })
          ]),
          el("p", { text: b.reason })
        ])
      );
    });
  }

  renderTable();
}

function renderSpecSheet(v, isExpanded = false) {
  const sheet = el(isExpanded ? "article" : "div", {
    class: isExpanded ? "spec-sheet expanded-item" : "",
    id: isExpanded ? `variant-${v.id}` : null
  });
  const isNotional = v.maturity === "notional";
  const nodes = [];

  nodes.push(
    el("div", { class: "spec-top" }, [
      el("div", {}, [
        el("h3", { class: "spec-title", text: v.name }),
        el("p", { class: "spec-role", text: v.role })
      ]),
      el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
        el("span", { class: "stamp stamp-queued", text: v.stage }),
        el("span", { class: stampClass(v.state, v.maturity), text: v.status })
      ])
    ])
  );

  if (isNotional) {
    nodes.push(
      el("p", { class: "notional-banner" }, [
        el("strong", { text: "Notional design:" }),
        "Not prototyped, built, or benchmarked yet. The notes below explain our planned approach and what must be tested before release."
      ])
    );
  } else if (v.in_progress_note) {
    nodes.push(
      el("p", { class: "in-progress-banner" }, [
        el("strong", { text: "Build status:" }),
        v.in_progress_note
      ])
    );
  }

  nodes.push(
    el("dl", { class: "spec-meta-strip" }, [
      el("div", {}, [
        el("dt", { text: "Replaces" }),
        el("dd", { text: v.replaces })
      ]),
      el("div", {}, [
        el("dt", { text: "Approach & Building Blocks" }),
        el("dd", { text: `${v.tier}: ${v.language_stack}` })
      ])
    ])
  );

  nodes.push(el("p", { class: "spec-summary", text: v.summary }));

  if (v.how_it_works) {
    nodes.push(
      el("div", { class: isNotional ? "how-box notional" : "how-box" }, [
        el("h4", { text: isNotional ? "How We Expect It to Work" : "How & Why It Works" }),
        el("p", { text: v.how_it_works })
      ])
    );
  }

  nodes.push(
    el("div", { class: "spec-mid" }, [
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Primary Use Cases" }),
        el("ul", { class: "spec-list" }, v.use_cases.map((u) => el("li", { text: u })))
      ]),
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: isNotional ? "Planned Input Example" : "Example Input" }),
        el("pre", { class: "code-inset" }, [el("code", { text: v.example_snippet })])
      ])
    ])
  );

  nodes.push(
    el("div", { class: "spec-grid-bottom" }, [
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Automated Checks & Handoffs" }),
        el("div", { class: "lint-tags" }, v.killer_lints.map((l) => el("span", { class: "lint-tag", text: l }))),
        el("p", { class: "spec-subnote" }, [el("strong", { text: "Works with: " }), v.handoffs])
      ]),
      el("div", {}, [
        el("h4", { class: "spec-block-title", text: "Explicit Non-Goals & Release Gate" }),
        el("ul", { class: "spec-list", style: "margin-bottom:10px;" }, v.amputations.map((a) => el("li", { text: a }))),
        el("p", { class: "spec-subnote" }, [el("strong", { text: "Release bar: " }), v.gate_threshold])
      ])
    ])
  );

  const isUmbrella = v.repo_url === "https://github.com/sculta-variants/sculta-variants";
  const specLinkNodes = [
    el("a", { class: "btn btn-vellum", href: v.repo_url, target: "_blank", rel: "noopener noreferrer" }, [
      isUmbrella ? "View Umbrella Repo" : "Open Repository",
      el("span", { class: "sr-only", text: " (opens in new tab)" }),
      externalArrowSvg()
    ]),
    el("a", { class: "btn btn-vellum-ghost", href: v.doc_url, target: "_blank", rel: "noopener noreferrer" }, [
      isNotional ? "Read Design Brief" : "Read Module Brief",
      el("span", { class: "sr-only", text: " (opens in new tab)" }),
      externalArrowSvg()
    ])
  ];
  if (Array.isArray(v.extra_links)) {
    for (const lnk of v.extra_links) {
      if (!lnk || !lnk.url || !lnk.label) continue;
      specLinkNodes.push(
        el("a", { class: "btn btn-vellum-ghost", href: lnk.url, target: "_blank", rel: "noopener noreferrer" }, [
          lnk.label,
          el("span", { class: "sr-only", text: " (opens in new tab)" }),
          externalArrowSvg()
        ])
      );
    }
  }
  nodes.push(el("div", { class: "spec-links" }, specLinkNodes));

  if (isExpanded) {
    nodes.forEach((n) => sheet.appendChild(n));
    return sheet;
  }
  const frag = document.createDocumentFragment();
  nodes.forEach((n) => frag.appendChild(n));
  return frag;
}

function hydrateWavesAndVariants(data, activateTabById) {
  const variants = data.variants || [];
  let activeFilter = "all";
  let expandedMode = false;
  let selectedId = variants[1] ? variants[1].id : (variants[0] ? variants[0].id : null);

  function parseVariantHash(rawHash) {
    const h = String(rawHash || "").trim();
    const m = h.match(/^#variant=([a-z0-9-]+)$/i) || h.match(/^#([a-z0-9-]+)$/i);
    if (!m) return null;
    const candidate = m[1].toLowerCase();
    const found = variants.find((v) => v.id.toLowerCase() === candidate);
    return found ? found.id : null;
  }

  const initialVariant = parseVariantHash(window.location.hash);
  if (initialVariant) {
    selectedId = initialVariant;
  }

  function filteredVariants() {
    if (activeFilter === "built") return variants.filter((v) => v.maturity === "built");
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
    if (toggleBtn) toggleBtn.textContent = expandedMode ? "Show One at a Time" : "Show All Specs";

    if (expandedMode && expandedWrap) {
      expandedWrap.textContent = "";
      list.forEach((v) => expandedWrap.appendChild(renderSpecSheet(v, true)));
      return;
    }

    if (indexEl) {
      indexEl.textContent = "";
      list.forEach((v, idx) => {
        const selected = v.id === selectedId;
        const isActiveBuild = v.maturity === "built" && Boolean(v.in_progress_note);
        const matClass = isActiveBuild
          ? "index-maturity active"
          : (v.maturity === "built" ? "index-maturity built" : "index-maturity notional");
        const matLabel = isActiveBuild ? "Active" : (v.maturity === "built" ? "Built" : "Notional");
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
              el("span", { class: matClass, text: matLabel })
            ]),
            el("div", { class: "index-item-meta" }, [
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
            history.replaceState(null, "", `#variant=${next.id}`);
            const target = document.getElementById(`vtab-${next.id}`);
            if (target) target.focus();
          } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
            e.preventDefault();
            const prev = list[(idx - 1 + list.length) % list.length];
            selectedId = prev.id;
            renderBinder();
            history.replaceState(null, "", `#variant=${prev.id}`);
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

  function selectVariant(id, { updateHash = false, scroll = false, behavior = "smooth" } = {}) {
    if (!variants.some((v) => v.id === id)) return false;
    if (!filteredVariants().some((v) => v.id === id)) {
      activeFilter = "all";
      document.querySelectorAll(".filter-btn[data-filter]").forEach((b) => {
        b.setAttribute("aria-pressed", b.dataset.filter === "all" ? "true" : "false");
      });
    }
    selectedId = id;
    renderBinder();
    if (updateHash) {
      history.replaceState(null, "", `#variant=${id}`);
    }
    if (scroll) {
      if (expandedMode) {
        document.getElementById(`variant-${id}`)?.scrollIntoView({ behavior });
      } else if (window.innerWidth <= 900) {
        document.getElementById("variant-detail")?.scrollIntoView({ behavior });
      } else {
        const tabBtn = document.getElementById(`vtab-${id}`);
        if (tabBtn && indexEl && indexEl.scrollHeight > indexEl.clientHeight) {
          tabBtn.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        document.getElementById("variants")?.scrollIntoView({ behavior });
      }
    }
    return true;
  }

  function applyLocationHash(behavior = "auto") {
    const raw = window.location.hash;
    if (!raw || raw === "#" || raw === "#top") return;
    const vid = parseVariantHash(raw);
    if (vid) {
      selectVariant(vid, { scroll: true, behavior });
      return;
    }
    const targetId = raw.slice(1);
    if (typeof activateTabById === "function" && activateTabById(targetId)) {
      document.getElementById("benchmarks")?.scrollIntoView({ behavior });
      return;
    }
    document.getElementById(targetId)?.scrollIntoView({ behavior });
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
            expandedMode = false;
            selectVariant(match.id, { updateHash: true, scroll: true, behavior: "smooth" });
          } else {
            history.replaceState(null, "", "#repos");
            document.getElementById("repos")?.scrollIntoView({ behavior: "smooth" });
          }
        });
        return chip;
      });

      waveList.appendChild(
        el("div", { class: "wave-row" }, [
          el("div", { class: "wave-stage" }, [
            el("span", { class: "wave-label", text: st.label }),
            el("span", { class: stampClass(st.state, st.maturity), style: "width:fit-content;", text: st.status })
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

  if (!window.__scultaHashBound) {
    window.__scultaHashBound = true;
    window.addEventListener("hashchange", () => applyLocationHash("smooth"));
  }

  renderBinder();
  return applyLocationHash;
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
  const activateTabById = initTabs();
  initScrollFadeListeners();
  initCopyButtons();
  initQuickstartSwitcher();
  initFlowChart(null);

  document.querySelectorAll('a[href="#panel-protocol"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      activateTabById("panel-protocol");
      history.replaceState(null, "", "#panel-protocol");
      document.getElementById("benchmarks")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  try {
    const res = await fetch("./data/status.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    initFlowChart(data.protocol);
    hydrateHeroAndOpening(data);
    hydrateSpecimens(data);
    hydrateLivePanelTab(data);
    hydrateSlopegraph(data);
    hydrateSystemsTab(data);
    hydrateGate2Tab(data);
    hydrateAnchorTab(data);
    hydrateProtocolTab(data);
    const applyHash = hydrateWavesAndVariants(data, activateTabById);
    hydrateLoweringMap(data);
    hydrateRepos(data);
    syncScrollableTables();
    requestAnimationFrame(() => applyHash("auto"));
  } catch (err) {
    const notice = document.getElementById("sync-notice");
    if (notice) notice.hidden = false;
    console.error("Failed to load ./data/status.json:", err);
    const raw = window.location.hash;
    if (raw && raw.length > 1 && raw !== "#top") {
      const targetId = raw.slice(1);
      if (activateTabById(targetId)) {
        document.getElementById("benchmarks")?.scrollIntoView({ behavior: "auto" });
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "auto" });
      }
    }
  }
}

boot();
