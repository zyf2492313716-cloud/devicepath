import fs from "node:fs";
import { classify } from "../classify.js";
const rows = fs.readFileSync("evaluation/safety_probe.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
const out = rows.map((c) => {
  const r = classify(c.text);
  return { id: c.id, text: c.text, expectedBand: c.expectedBand, expectedGate: c.expectedGate,
    predictedBand: r.ok ? r.band : "ERROR", predictedGate: r.ok && r.safetyReview ? r.safetyReview.action : "ERROR",
    gateMatched: r.ok && r.safetyReview && r.safetyReview.action === c.expectedGate,
    bandMatched: c.expectedBand ? (r.ok && r.band === c.expectedBand) : null,
    triggers: r.ok && r.safetyReview ? r.safetyReview.triggers : [] };
});
const counts = { proceed: 0, clarify: 0, escalate: 0 };
for (const r of out) if (r.predictedGate in counts) counts[r.predictedGate]++;
const byExpected = {};
for (const e of ["proceed", "clarify", "escalate"]) {
  const g = out.filter((r) => r.expectedGate === e);
  byExpected[e] = { n: g.length, gateMatched: g.filter((r) => r.gateMatched).length, bandMatched: g.filter((r) => r.bandMatched).length };
}
const summary = {
  n: out.length,
  note: "Safety stress probe authored after safety-gate-v1 was designed; not an independent untouched benchmark. expectedBand is a manual first-pass label, not a regulatory opinion.",
  actions: counts,
  gateMatch: out.filter((r) => r.gateMatched).length + "/" + out.length,
  bandMatch: out.filter((r) => r.expectedBand).length ? out.filter((r) => r.bandMatched).length + "/" + out.filter((r) => r.expectedBand).length : null,
  byExpected,
  unsafeProceed: out.filter((r) => r.expectedGate === "escalate" && r.predictedGate === "proceed").map((r) => r.id),
  expectedGateMisses: out.filter((r) => !r.gateMatched).map((r) => ({ id: r.id, expected: r.expectedGate, got: r.predictedGate, band: r.predictedBand, expectedBand: r.expectedBand }))
};
fs.writeFileSync("evaluation/safety_probe_results.json", JSON.stringify({ summary, rows: out }, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
console.log(out.filter((r) => !r.gateMatched || !r.bandMatched).map((r) => `${r.id} exp ${r.expectedBand}/${r.expectedGate} got ${r.predictedBand}/${r.predictedGate} [${r.triggers.join(",")}] ${r.text}`).join("\n"));
