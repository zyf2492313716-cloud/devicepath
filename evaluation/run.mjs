import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { classify } from "../classify.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const casesPath = process.env.EVAL_CASES ? path.resolve(process.env.EVAL_CASES) : path.join(here, "cases.jsonl");
const outPath = process.env.EVAL_OUT ? path.resolve(process.env.EVAL_OUT) : path.join(here, "results.json");
const cases = fs.readFileSync(casesPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const rows = cases.map((c) => {
  const r = classify(c.text);
  return {
    id: c.id, text: c.text, expectedBand: c.expectedBand, expectedCode: c.expectedCode,
    claimRisk: c.claimRisk, predictedBand: r.ok ? r.band : "ERROR",
    predictedCode: r.ok && r.category ? r.category.code : null,
    predictedName: r.ok && r.category ? r.category.name : null,
    confidence: r.ok ? r.confidence : null, source: r.ok ? r.source : null,
    claimFlag: r.ok ? Boolean(r.claimRisk) : false,
    safetyAction: r.ok && r.safetyReview ? r.safetyReview.action : null,
    safetyWithhold: r.ok && r.safetyReview ? r.safetyReview.withholdClass : false,
    safetyRequiredAction: r.ok && r.safetyReview ? r.safetyReview.requiredAction : null,
    safetyTriggers: r.ok && r.safetyReview ? r.safetyReview.triggers : [],
    ok: r.ok
  };
});
const classes = ["I", "II", "III", "NONE"];
const confusion = Object.fromEntries(classes.map((a) => [a, Object.fromEntries(classes.map((b) => [b, 0]))]));
for (const r of rows) confusion[r.expectedBand][r.predictedBand] = (confusion[r.expectedBand][r.predictedBand] || 0) + 1;
const byBand = Object.fromEntries(classes.map((b) => {
  const rs = rows.filter((r) => r.expectedBand === b);
  return [b, { n: rs.length, correct: rs.filter((r) => r.predictedBand === b).length, accuracy: +(rs.filter((r) => r.predictedBand === b).length / rs.length).toFixed(3) }];
}));
const codeRows = rows.filter((r) => r.expectedCode);
const exactCode = codeRows.filter((r) => r.predictedCode === r.expectedCode).length;
const highRows = rows.filter((r) => r.confidence === "high");
const highCorrect = highRows.filter((r) => r.predictedBand === r.expectedBand).length;
const under = rows.filter((r) => r.expectedBand === "III" && (r.predictedBand === "II" || r.predictedBand === "I"));
const over = rows.filter((r) => r.expectedBand === "NONE" && r.predictedBand !== "NONE");
const claimRows = rows.filter((r) => r.claimRisk);
const flagRows = rows.filter((r) => r.claimFlag);
const summary = {
  generated: new Date().toISOString().slice(0, 10),
  casesFile: path.basename(casesPath),
  casesSha256: crypto.createHash("sha256").update(fs.readFileSync(casesPath)).digest("hex"),
  protocol: "Catalogue-grounded evaluation. Cases written from NMPA catalogue entries and common consumer-wellness use descriptions; expected band is the catalogue class of the named entry (or NONE for explicit non-disease wellness products). Not an official NMPA decision and not independent clinical validation.",
  total: rows.length,
  classAccuracy: +(rows.filter((r) => r.predictedBand === r.expectedBand).length / rows.length).toFixed(3),
  byBand,
  confusion,
  exactCodeApplicable: codeRows.length,
  exactCodeCorrect: exactCode,
  exactCodeAccuracy: codeRows.length ? +(exactCode / codeRows.length).toFixed(3) : null,
  highConfidence: { n: highRows.length, correct: highCorrect, precision: highRows.length ? +(highCorrect / highRows.length).toFixed(3) : null, coverage: +(highRows.length / rows.length).toFixed(3) },
  underclassification: { n: under.length, ids: under.map((r) => r.id), rate: +(under.length / rows.filter((r) => r.expectedBand === "III").length).toFixed(3) },
  outOfScopeFalseDevice: { n: over.length, ids: over.map((r) => r.id) },
  claimRiskFlag: { casesWithClaimRisk: claimRows.length, expected: claimRows.map((r) => r.id), flagged: flagRows.map((r) => r.id), recall: claimRows.length ? +(claimRows.filter((r) => r.claimFlag).length / claimRows.length).toFixed(3) : null, note: claimRows.length ? "Evaluated on the claim-risk-positive rows in this cases file; the eight separate wording probes are reported under claimRiskProbe." : "This cases file has no claim-risk-positive rows; claim-risk flagging is evaluated separately in claimRiskProbe (eight wording probes)." },
  failures: rows.filter((r) => r.predictedBand !== r.expectedBand || (r.expectedCode && r.predictedCode !== r.expectedCode)).map((r) => ({ id: r.id, expected: r.expectedBand + (r.expectedCode ? " " + r.expectedCode : ""), predicted: r.predictedBand + (r.predictedCode ? " " + r.predictedCode : ""), text: r.text, source: r.source, confidence: r.confidence, safetyAction: r.safetyAction, safetyTriggers: r.safetyTriggers }))
};
const wrong = rows.filter((r) => r.predictedBand !== r.expectedBand);
const withheld = rows.filter((r) => r.safetyWithhold);
const proceed = rows.filter((r) => !r.safetyWithhold);
const actions = { proceed: 0, clarify: 0, escalate: 0 };
for (const r of rows) if (r.safetyAction in actions) actions[r.safetyAction] += 1;
const proceedCorrect = proceed.filter((r) => r.predictedBand === r.expectedBand).length;
const underRows = rows.filter((r) => r.expectedBand === "III" && (r.predictedBand === "II" || r.predictedBand === "I"));
const hiProceed = proceed.filter((r) => r.confidence === "high");
const hiProceedCorrect = hiProceed.filter((r) => r.predictedBand === r.expectedBand).length;
summary.safetyGate = {
  policyVersion: "safety-gate-v1",
  note: "Post-classification gate; it does not change predictedBand. withholdClass means clarify or escalate before relying on the band. On the frozen holdout this is regression evidence after error analysis, not an untouched test.",
  actions,
  withheld: withheld.length,
  abstentionRate: +(withheld.length / rows.length).toFixed(3),
  retainedCoverage: +(proceed.length / rows.length).toFixed(3),
  retainedBandAccuracy: proceed.length ? +(proceedCorrect / proceed.length).toFixed(3) : null,
  errors: { total: wrong.length, withheld: wrong.filter((r) => r.safetyWithhold).length, caughtRate: wrong.length ? +(wrong.filter((r) => r.safetyWithhold).length / wrong.length).toFixed(3) : null, residualProceedIds: wrong.filter((r) => !r.safetyWithhold).map((r) => r.id) },
  classIIIUnderclass: { n: underRows.length, withheld: underRows.filter((r) => r.safetyWithhold).length, ids: underRows.map((r) => ({ id: r.id, action: r.safetyAction, triggers: r.safetyTriggers })) },
  highConfidenceAfterGate: { n: hiProceed.length, correct: hiProceedCorrect, precision: hiProceed.length ? +(hiProceedCorrect / hiProceed.length).toFixed(3) : null, coverage: +(hiProceed.length / rows.length).toFixed(3), withheldHighConfidence: rows.filter((r) => r.confidence === "high" && r.safetyWithhold).map((r) => r.id) }
};
let probe = null;
const probePath = path.join(here, "claim_risk_probe.jsonl");
if (fs.existsSync(probePath)) {
  const pc = fs.readFileSync(probePath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const pr = pc.map((c) => {
    const r = classify(c.text);
    return { id: c.id, text: c.text, expectedBand: c.expectedBand, predictedBand: r.ok ? r.band : "ERROR", expectedFlag: c.claimRisk, flagged: r.ok ? Boolean(r.claimRisk) : false, safetyAction: r.ok && r.safetyReview ? r.safetyReview.action : null, safetyWithhold: r.ok && r.safetyReview ? r.safetyReview.withholdClass : false };
  });
  probe = {
    n: pr.length,
    bandCorrect: pr.filter((r) => r.predictedBand === r.expectedBand).length,
    flagCorrect: pr.filter((r) => r.flagged === r.expectedFlag).length,
    rows: pr
  };
  summary.claimRiskProbe = probe;
}
fs.writeFileSync(outPath, JSON.stringify({ summary, rows, probe }, null, 2));
console.log(JSON.stringify(summary, null, 2));
