import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const read = (name) => JSON.parse(readFileSync(join(here, name), "utf8"));
const cases = readFileSync(join(here, "cases.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line));
const labels = read("astra_labels.json");
const results = read("results.json");

let expectedAgree = 0;
let engineAgree = 0;
const disagreements = [];
for (const c of cases) {
  const label = labels[c.id];
  const row = results.rows.find((r) => r.id === c.id);
  if (label === c.expectedBand) expectedAgree += 1;
  if (label === row.predictedBand) engineAgree += 1;
  if (label !== c.expectedBand || label !== row.predictedBand) disagreements.push({ id: c.id, expected: c.expectedBand, engine: row.predictedBand, annotator: label });
}
console.log(JSON.stringify({ n: cases.length, annotatorVsExpected: expectedAgree, annotatorVsEngine: engineAgree, disagreements }, null, 2));
