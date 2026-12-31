import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { manifestAllowsPeer } from "../runtime/engine.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));

test("Field Desk allows exactly its declared DevicePath origin and rejects other peers", () => {
  const desk = readJson("peer/agent-manifest.json");
  assert.equal(manifestAllowsPeer("https://zyf2492313716-cloud.github.io/devicepath/", desk), true);
  assert.equal(manifestAllowsPeer("https://evil.example/devicepath/", desk), false);
  assert.equal(manifestAllowsPeer("http://zyf2492313716-cloud.github.io/devicepath/", desk), false);
  assert.equal(manifestAllowsPeer("https://zyf2492313716-cloud.github.io.evil.example/", desk), false);
});

test("DevicePath root manifest does not call peers", () => {
  const rootManifest = readJson("agent-manifest.json");
  assert.deepEqual(rootManifest.allowed_peers, []);
  assert.equal(manifestAllowsPeer("https://zyf2492313716-cloud.github.io/devicepath/", rootManifest), false);
});

test("DevicePath bridge exposes only read actions with bounded input", () => {
  const actions = [];
  registerBridgeActions({ register: (action) => actions.push(action) });
  assert.deepEqual(actions.map((a) => a.name), ["classify_device", "get_precheck_state"]);
  assert.ok(actions.every((a) => a.effect === "read"));
  const text = actions[0].inputSchema.properties.text;
  assert.equal(text.maxLength, 1200);
  assert.equal(text.minLength, 3);
  assert.equal(actions[0].inputSchema.additionalProperties, false);
  assert.equal(actions[1].inputSchema.additionalProperties, false);
});

test("classify_device refuses an over-long description instead of forwarding it", () => {
  const actions = [];
  registerBridgeActions({ register: (action) => actions.push(action) });
  const classifyAction = actions[0];
  const result = classifyAction.execute({ text: "x".repeat(1201) });
  assert.equal(result.ok, false);
});
