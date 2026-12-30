import test from "node:test";
import assert from "node:assert/strict";
import { classify } from "../classify.js";

const cases = [
  ["A home-use blood glucose meter reads a finger-stick strip.", "II", "22-02-02"],
  ["A wearable single-lead ECG patch worn for 14 days that flags atrial fibrillation.", "II", "07-03-01"],
  ["IVD reagent for HIV antibody screening in donated blood.", "III", null],
  ["Drug-eluting coronary stent implanted in the artery.", "III", null],
  ["An implantable pacemaker.", "III", null],
  ["A surgical mask for single use.", "II", "14-13-04"],
  ["A smart massage gun for sore muscles.", "NONE", null]
];

for (const [query, band, code] of cases) {
  test(`classifies: ${query.slice(0, 48)}`, () => {
    const result = classify(query);
    assert.equal(result.ok, true);
    assert.equal(result.band, band);
    if (code) assert.equal(result.category?.code, code);
    assert.ok(Array.isArray(result.gaps));
    assert.ok(result.gaps.length > 0);
  });
}

test("rejects descriptions that are too short", () => {
  const result = classify("a");
  assert.equal(result.ok, false);
  assert.match(result.error, /description|describe/i);
});
