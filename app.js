import { classify } from "./classify.js";

const state = { query: "", result: null };

const CONF_W = { high: 88, medium: 58, low: 30 };

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderEmpty() {
  const el = document.querySelector("#result");
  if (el) el.innerHTML = `<div class="empty">Your first-pass brief will appear here: a class band with confidence, the closest catalogue entry, what a reviewer opens first, and a warning when your wording claims more than your device should.</div>`;
  const copy = document.querySelector("#copy-btn");
  if (copy) copy.disabled = true;
}

function renderResult(result) {
  const el = document.querySelector("#result");
  if (!el) return;
  if (!result || result.ok === false) {
    el.innerHTML = `<div class="empty">${esc(result?.error || "Add a little more detail about the device and its intended use.")}</div>`;
    const copy = document.querySelector("#copy-btn");
    if (copy) copy.disabled = true;
    return;
  }
  const c = result.category;
  const band = result.band || "NONE";
  const pct = CONF_W[result.confidence] || 30;
  const near = (result.near || []).map((n) =>
    `<tr><td>${esc(n.code)}</td><td>${esc(n.name)}</td><td>${n.class ? "Class " + esc(n.class) : "—"}</td></tr>`
  ).join("");
  const safety = result.safetyReview;
  const safetyBanner = safety && safety.withholdClass
    ? `<div class="safety-review ${esc(safety.action)}"><b>${safety.action === "escalate" ? "Safety review · class withheld pending regulatory review" : "Safety review · confirm intended use before relying on this band"}</b><p>${esc((safety.reasons || []).join(" "))}</p>${safety.question ? `<p><b>Ask:</b> ${esc(safety.question)}</p>` : ""}</div>`
    : "";
  el.innerHTML = `
    <div class="kicker">First-pass brief</div>
    ${safetyBanner}
    <div class="band ${esc(band)}">${esc(result.bandLabel || band)}</div>
    ${c ? `<h4>${esc(c.name)}</h4><div class="cat-meta">Catalogue ${esc(c.code)} · Class ${esc(c.class)} · matched by ${esc(result.source)}</div>` : `<div class="cat-meta">No single catalogue entry matched at this confidence · source ${esc(result.source)}</div>`}
    <p class="reason">${esc(result.reason)}</p>
    <div class="conf"><span>Confidence ${esc(result.confidence)}</span><span class="bar"><i style="width:${pct}%"></i></span></div>
    ${result.claimRisk ? `<div class="risk"><b>Claim risk. </b>${esc(result.claimRisk)}</div>` : ""}
    <div class="kicker">What a reviewer opens first</div>
    <ol class="gaps">${(result.gaps || []).slice(0, 4).map((g) => `<li>${esc(g)}</li>`).join("")}</ol>
    ${near ? `<div class="near"><div class="kicker">Nearby catalogue entries</div><table>${near}</table></div>` : ""}
    <div class="disclaimer">First pass from a bundled catalogue snapshot; not a regulatory opinion. A written classification opinion from NMPA or a notified body is the only binding answer.</div>`;
  const copy = document.querySelector("#copy-btn");
  if (copy) copy.disabled = false;
}

export const App = {
  page: {
    classify(text) {
      const t = String(text || "").trim();
      if (t.length < 3) {
        const bad = { ok: false, error: "Describe the device in at least a few words." };
        state.query = t;
        state.result = bad;
        renderResult(bad);
        return bad;
      }
      const result = classify(t);
      state.query = t;
      state.result = result;
      renderResult(result);
      const url = new URL(location.href);
      if (result.ok) url.searchParams.set("q", t);
      else url.searchParams.delete("q");
      history.replaceState(null, "", url);
      return result;
    },
    getState() {
      return {
        query: state.query,
        hasResult: !!(state.result && state.result.ok),
        result: state.result && state.result.ok ? state.result : null,
        sampleQueries: [
          "Home-use blood glucose meter with test strips",
          "AI software that detects lung nodules on CT scans",
          "Drug-eluting coronary stent implanted in the artery",
          "Massage gun for muscle relaxation",
          "IVD reagent for HIV antibody screening in donated blood"
        ]
      };
    }
  }
};

function boot() {
  const form = document.querySelector("#precheck-form");
  const input = document.querySelector("#device-text");
  const chips = document.querySelector("#chips");
  const copy = document.querySelector("#copy-btn");
  if (!form || !input) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    App.page.classify(input.value);
  });
  chips?.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    input.value = btn.dataset.q || "";
    App.page.classify(input.value);
  });
  copy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      const old = copy.textContent;
      copy.textContent = "Link copied";
      setTimeout(() => (copy.textContent = old), 1600);
    } catch {
      prompt("Copy this link", location.href);
    }
  });
  const q = new URLSearchParams(location.search).get("q");
  if (q) {
    input.value = q;
    App.page.classify(q);
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}
