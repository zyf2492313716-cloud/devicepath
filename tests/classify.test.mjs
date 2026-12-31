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

test("a multi-device description follows the highest band and names a device in that band", () => {
  const result = classify("家用血糖仪和植入式心脏起搏器");
  assert.equal(result.band, "III");
  assert.equal(result.category?.code, "12-01-01");
  assert.equal(result.category?.class, "III");
});

test("generic and endoscopic ligators map to separate catalogue entries", () => {
  assert.equal(classify("内窥镜用套扎器，用于内镜下套扎息肉。").category?.code, "02-15-23");
  assert.equal(classify("套扎器，用于组织套扎。").category?.code, "02-15-01");
});

test("external fixator is handled as its own family, not an implant trigger", () => {
  const result = classify("外固定支架，用于骨折外固定。");
  assert.equal(result.band, "III");
  assert.equal(result.category?.code, "04-13-02");
  assert.equal(result.source, "family");
});
