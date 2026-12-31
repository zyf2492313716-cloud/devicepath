import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Engine, manifestAllowsPeer } from "../runtime/engine.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const desk = JSON.parse(fs.readFileSync(path.join(root, "peer/agent-manifest.json"), "utf8"));
const CALLEE = "https://zyf2492313716-cloud.github.io/devicepath/devicepath";
const CROSS_ORIGIN_FIELD_DESK = "https://raw.githack.com/zyf2492313716-cloud/devicepath/fielddesk/peer/index.html";
const SAME_ORIGIN_MIRROR = "https://zyf2492313716-cloud.github.io/devicepath-fielddesk/";

test("Field Desk cross-origin URL is a different host; GitHub Pages mirror is same-origin", () => {
  const callee = new URL(CALLEE);
  const cross = new URL(CROSS_ORIGIN_FIELD_DESK);
  const mirror = new URL(SAME_ORIGIN_MIRROR);
  assert.notEqual(cross.origin, callee.origin);
  assert.equal(mirror.origin, callee.origin);
});

test("unauthorized origin is rejected by the runtime peer gate before any load", () => {
  const engine = new Engine({ originUrl: CROSS_ORIGIN_FIELD_DESK });
  engine.top = { manifest: desk };
  assert.doesNotThrow(() => engine._assertAllowedPeer(CALLEE, desk));
  assert.throws(() => engine._assertAllowedPeer("https://evil.example/devicepath/", desk), /Policy: evil\.example is not in .*allowed_peers/);
  assert.throws(() => engine._assertAllowedPeer("http://zyf2492313716-cloud.github.io/devicepath/devicepath", desk), /Policy:/);
  assert.equal(manifestAllowsPeer("https://zyf2492313716-cloud.github.io.evil.example/devicepath/", desk), false);
});

test("denied consent returns decline, records no approval and never opens the peer", async () => {
  const engine = new Engine({ originUrl: CROSS_ORIGIN_FIELD_DESK });
  let seen = null;
  engine.onConsent = async (info) => { seen = info; return "decline"; };
  const decision = await engine.requestConsent({ peerOrigin: "https://zyf2492313716-cloud.github.io", peerName: "DevicePath", request: "Class for a home-use blood glucose meter" });
  assert.equal(decision, "decline");
  assert.equal(seen.peerOrigin, "https://zyf2492313716-cloud.github.io");
  assert.equal(engine.consent.size, 0);
  engine.onConsent = async () => "not-a-decision";
  assert.equal(await engine.requestConsent({ peerOrigin: "https://zyf2492313716-cloud.github.io", peerName: "DevicePath", request: "again" }), "decline");
  assert.equal(engine.consent.size, 0);
});

test("allow is required before a peer origin is remembered", async () => {
  const engine = new Engine({ originUrl: CROSS_ORIGIN_FIELD_DESK });
  engine.onConsent = async () => "allow";
  assert.equal(await engine.requestConsent({ peerOrigin: "https://zyf2492313716-cloud.github.io", peerName: "DevicePath", request: "one call" }), "allow");
  assert.equal(engine.consent.size, 0);
  engine.onConsent = async () => "always";
  assert.equal(await engine.requestConsent({ peerOrigin: "https://zyf2492313716-cloud.github.io", peerName: "DevicePath", request: "remember" }), "allow");
  assert.equal(engine.consent.get("https://zyf2492313716-cloud.github.io"), "always");
});
