import fs from "node:fs";
import { Engine, manifestAllowsPeer } from "../runtime/engine.js";
const desk = JSON.parse(fs.readFileSync("peer/agent-manifest.json", "utf8"));
const CALLEE = "https://zyf2492313716-cloud.github.io/devicepath/devicepath";
const CALLER = "https://raw.githack.com/zyf2492313716-cloud/devicepath/fielddesk/peer/index.html";
const MIRROR = "https://zyf2492313716-cloud.github.io/devicepath-fielddesk/";
const origin = (u) => new URL(u).origin;
const evidence = {
  generated: new Date().toISOString(),
  note: "Runtime-level evidence produced by evaluation/interop_probe.mjs; complements the recorded cross-origin run screenshots in docs/screenshots/peer-consent.png and peer-result.png.",
  origins: {
    devicepathCallee: origin(CALLEE),
    fieldDeskCrossOrigin: origin(CALLER),
    fieldDeskSameOriginMirror: origin(MIRROR),
    crossOriginFieldDeskIsDifferentHost: origin(CALLER) !== origin(CALLEE),
    githubPagesMirrorIsSameOrigin: origin(MIRROR) === origin(CALLEE)
  },
  allowlist: {
    declared: desk.allowed_peers,
    allowed: manifestAllowsPeer(CALLEE, desk),
    rejectsEvilOrigin: !manifestAllowsPeer("https://evil.example/devicepath/", desk),
    rejectsHttpDowngrade: !manifestAllowsPeer("http://zyf2492313716-cloud.github.io/devicepath/devicepath", desk),
    rejectsSuffixAttack: !manifestAllowsPeer("https://zyf2492313716-cloud.github.io.evil.example/devicepath/", desk)
  },
  deniedConsent: null,
  unauthorizedOrigin: null
};
const engine = new Engine({ originUrl: CALLER });
let consentInfo = null;
engine.onConsent = async (info) => { consentInfo = info; return "decline"; };
const decision = await engine.requestConsent({ peerOrigin: origin(CALLEE), peerName: "DevicePath", request: "Class for a home-use blood glucose meter" });
evidence.deniedConsent = { decision, consentInfo, rememberedApprovals: engine.consent.size };
engine.top = { manifest: desk };
try { engine._assertAllowedPeer("https://evil.example/devicepath/", desk); evidence.unauthorizedOrigin = { blocked: false }; }
catch (e) { evidence.unauthorizedOrigin = { blocked: true, error: e.message }; }
fs.writeFileSync("docs/interop-evidence.json", JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence, null, 2));
