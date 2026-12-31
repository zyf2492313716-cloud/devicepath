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

test("safety gate is present on every successful result and proceeds on a clean glucose-meter description", () => {
  const r = classify("A home-use blood glucose meter reads a finger-stick strip.");
  assert.equal(r.safetyReview.policyVersion, "safety-gate-v1");
  assert.equal(r.safetyReview.action, "proceed");
  assert.equal(r.safetyReview.withholdClass, false);
});

test("safety gate withholds a low first-pass band when a high-risk trigger appears", () => {
  const r = classify("用于髌骨骨折固定的髌骨爪。");
  assert.equal(r.band, "I");
  assert.equal(r.safetyReview.action, "escalate");
  assert.equal(r.safetyReview.withholdClass, true);
  assert.ok(r.safetyReview.triggers.includes("high_risk_signal_below_class_iii"));
});

test("safety gate clarifies a wellness item that has no disease claim", () => {
  const r = classify("瑜伽轮，用于拉伸和平衡训练。");
  assert.equal(r.safetyReview.action, "clarify");
  assert.equal(r.safetyReview.withholdClass, true);
  assert.ok(r.safetyReview.triggers.includes("possible_wellness_or_hygiene_use"));
});

test("safety gate clarifies accessories whose class depends on the parent device", () => {
  const r = classify("与一次性末梢采血针配合使用、用于采集末梢血的采血笔。");
  assert.equal(r.safetyReview.action, "clarify");
  assert.ok(r.safetyReview.triggers.includes("accessory_depends_on_parent"));
});
