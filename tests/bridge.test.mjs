import test from "node:test";
import assert from "node:assert/strict";
import { registerActions } from "../bridge/bridge-actions.js";

function registry() {
  const actions = [];
  registerActions({ register: (action) => actions.push(action) });
  return actions;
}

test("bridge exposes read-only DevicePath actions", () => {
  const actions = registry();
  assert.deepEqual(actions.map((action) => action.name), ["classify_device", "get_precheck_state"]);
  assert.ok(actions.every((action) => action.effect === "read"));
  assert.ok(actions.every((action) => action.callerOrigins.includes("*")));
});

test("bridge classifies a device and keeps the latest result", () => {
  const [classifyAction, stateAction] = registry();
  const result = classifyAction.execute({ text: "Home-use blood glucose meter with test strips" });
  assert.equal(result.ok, true);
  assert.equal(result.band, "II");
  assert.equal(result.category.code, "22-02-02");

  const state = stateAction.execute();
  assert.equal(state.hasResult, true);
  assert.equal(state.result.band, "II");
  assert.equal(state.sampleQueries.length, 5);
});

test("bridge reports a helpful error and clears the previous result for a too-short query", () => {
  const [classifyAction, stateAction] = registry();
  classifyAction.execute({ text: "Home-use blood glucose meter with test strips" });
  const result = classifyAction.execute({ text: "a" });
  assert.equal(result.ok, false);
  assert.match(result.error, /at least/i);
  assert.equal(stateAction.execute().hasResult, false);
});
