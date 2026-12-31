# DevicePath

**The NMPA door, before you knock.** Describe a medical device in one sentence and get a grounded first-pass NMPA class, the closest catalogue entry, the first dossier items a reviewer opens, and a warning when your wording raises the class.

Built for the **Open Agentic Web Challenge** (Devpost, 2026–27).

Live site: https://zyf2492313716-cloud.github.io/devicepath/

**Current 2:36 walkthrough (safety gate, cross-origin Field Desk run, MCP and holdout numbers):** https://zyf2492313716-cloud.github.io/devicepath/watch.html — plays inline; the file is also a [release asset](https://github.com/zyf2492313716-cloud/devicepath/releases/download/v7-demo/devicepath-demo-v7.mp4). YouTube's daily upload limit blocked a second upload on 31 December 2026; the older classifier-only cut stays on Devpost and is labelled as such.

![DevicePath landing page](docs/screenshots/precheck-result.png)

![A first-pass NMPA brief for a wearable ECG patch](docs/screenshots/precheck-brief.png)

![The two-agent bench answering a massage-gun question](docs/screenshots/agent-bench.png)

![DevicePath architecture: Field Desk caller, published read-only bridge, deterministic rule engine and frozen evaluation](docs/screenshots/architecture.png)

## Peer-agent demonstration

A separate caller site, **DevicePath Field Desk**, shows DevicePath being used by another agentic website rather than only by its own page. The Field Desk asks its own model to turn a plain description into one sentence, shows a consent card naming DevicePath and the request, then loads DevicePath's published network and runs its read-only bridge actions on DevicePath's origin.

- Field Desk cross-origin page: https://raw.githack.com/zyf2492313716-cloud/devicepath/52da0a5/peer/index.html — host `raw.githack.com`, a genuinely different origin from DevicePath
- Field Desk same-origin GitHub Pages mirror: https://zyf2492313716-cloud.github.io/devicepath-fielddesk/ — same host as DevicePath, so this copy is NOT cross-origin
- Same-origin mirror inside the DevicePath site: https://zyf2492313716-cloud.github.io/devicepath/peer/
- DevicePath live page: https://zyf2492313716-cloud.github.io/devicepath/
- Origin table, denied-consent trace and policy rejections: [`docs/INTEROP_PROOF.md`](docs/INTEROP_PROOF.md)
- Source and call path: [`peer/README.md`](peer/README.md)

The raw.githack copy is served from a different host than DevicePath, so the runtime shows a consent card naming `zyf2492313716-cloud.github.io` before calling DevicePath. A real run on 2026-12-31 from that cross-origin copy, on a real model (`claude-haiku-4-5-20251001`), showed the consent card and returned Class II · registration, catalogue 22-02-02, medium confidence for a home-use blood glucose meter. Screenshots: [`docs/screenshots/peer-consent.png`](docs/screenshots/peer-consent.png) and [`docs/screenshots/peer-result.png`](docs/screenshots/peer-result.png). The separate `devicepath-fielddesk` GitHub Pages repo shares the DevicePath hostname, so it is a same-origin mirror, not cross-origin evidence.

`allowed_peers` stays empty in this root manifest because DevicePath is the callee here, not the caller; the Field Desk's own manifest lists only `https://zyf2492313716-cloud.github.io` as its allowed peer. `tests/policy.test.mjs` checks that allowlist against an unrelated origin, an HTTP downgrade and a suffix attack, checks that the root manifest allows no peers, and checks that every bridge action is read-only with bounded input. The trust boundary and remaining gaps are written in [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md).

## What it does

- **Deterministic precheck.** A rule engine classifies a device description against a 3,022-entry snapshot of the NMPA Medical Device Classification Catalogue. No model is needed for the result.
- **Explainable brief.** Each result carries the band, the matched catalogue entry and code, a confidence level, the reason, the first dossier items, claim-wording risk, nearby catalogue entries, and a `safetyReview` gate that says proceed, ask one question, or withhold the class and escalate.
- **Consistent multi-device handling.** When one sentence names a low-risk and a high-risk device together, both the band and the displayed category follow the highest-risk trigger. For example, a blood glucose meter plus an implantable pacemaker returns Class III with the pacemaker entry, not a Class II category beside a Class III band.
- **Shareable state.** The current query lives in `?q=`; the brief can be copied as a link.
- **Two-agent bench.** A Neuro SAN network in the browser: a front concierge calls `classify_device`, then hands the result to a dossier planner that reads the brief left on the page. The visitor supplies their own model provider and key.
- **Callable by other agent sites.** The published network and its bridge share the read-only `classify_device` and `get_precheck_state` actions with any origin (the classifier reads only public catalogue data and the caller's own text).

## Evaluation

Two sets of 80 catalogue-grounded cases, twenty in each band (Class I, Class II, Class III, out of scope). Both were written from named NMPA catalogue entries and explicit non-disease wellness uses. The table separates the development set, which the rules were tuned on, from the frozen holdout, which has been run once and not edited since.

| Measure | Development set | Frozen holdout, first run |
| --- | --- | --- |
| Band accuracy, all 80 | 80 / 80 · 100% | 69 / 80 · 86.3% |
| Class I / II / III / out of scope | 100% / 100% / 100% / 100% | 85% / 100% / 85% / 75% |
| Class III underclassified | 0 / 20 | 3 / 20 (HIII03 → II, HIII15 → I, HIII17 → II) |
| Exact catalogue code | 60 / 60 · 100% | 48 / 60 · 80% |
| High-confidence precision | 100% at 22.5% coverage | 17 / 19 · 89.5% precision at 23.75% coverage |
| Out-of-scope wellness products called devices | 0 / 20 | 5 / 20 |
| Claim-risk wording probes | 8 / 8 flags, 8 / 8 bands | not run on holdout |

The development set began at 76 / 80. Four band misses were then fixed with general rules (an accessory lane for cuffs, ECG lead wires and imaging plates; negation-aware handling of "not intended for disease diagnosis"), so that set is a regression benchmark, not a held-out test. A blind model annotator (`gpt-6.3-astra`, given only descriptions and a four-band rubric) was collected before those fixes and agreed with the frozen development labels on 80 / 80, including all four engine misses. That checks the labels against a second implementation, not against a human regulator. One frozen development label (`III17`) was corrected from `6840-01-064` to `6840-01-070` after the catalogue was re-read: `-064` is Anti-HBe, `-070` is HBV nucleic acid; the engine had already returned `-070`.

The holdout was written before its first run on 2026-12-31, hashed (`evaluation/holdout_cases.jsonl`, SHA-256 `913ff38dcec4dc700953ee2fd20b4fe933d4dad17c9ff7bf4f001ad4986e2199`), and first scored 69 / 80. Its misses are the honest raw-classifier limit: three Class III devices are undercalled (a gene sequencer called Class II, a patellar claw called Class I, a 3D-printed dental ceramic called Class II) and five wellness items (yoga wheel, yoga block, sports headband, water flosser, electric toothbrush) are called devices. After that first run we examined those failures to design the safety gate below, so the holdout is now regression evidence for the gate, not an untouched test; the raw band results are unchanged. The full failure list is in `evaluation/holdout_results.json`. Run it with `EVAL_CASES=evaluation/holdout_cases.jsonl EVAL_OUT=evaluation/holdout_results.json npm run eval`; the protocol is in `evaluation/HOLDOUT_PROTOCOL.md`. Full development protocol, confusion matrix, annotator details and remaining limits: [`evaluation/README.md`](evaluation/README.md), [`evaluation/second_annotator.md`](evaluation/second_annotator.md); sources and scope: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

## Safety gate

Every successful result carries `safetyReview` (`policyVersion: "safety-gate-v1"`): `action` is `proceed`, `clarify` or `escalate`, with `withholdClass`, `requiredAction`, `triggers`, `reasons` and one `question`. It never changes the deterministic band. It withholds the class when a high-risk trigger sits below Class III, a 3D-printed dental material is called lower than Class III, an accessory depends on its parent device, a wellness or hygiene item has no disease claim, candidates conflict at low confidence, or a diagnostic software claim is called below Class III. The page shows the banner; the agent instructions forbid stating the band as established or calling `dossier_planner` while `withholdClass` is true.

![Safety gate: a patellar claw returns Class I but withholds the band and escalates for regulatory review](docs/screenshots/safety-escalate.png)

![Safety gate: a yoga wheel returns Class II but withholds the band and asks one clarifying question about intended use](docs/screenshots/safety-clarify.png)

Both captures above are live results from the published page with the real classifier: the patellar claw is a holdout Class III underclassification that the gate catches, and the yoga wheel is a holdout out-of-scope item that the gate catches. The gate does not rewrite the band; it withholds it and states the next action.

| Safety gate result | Development set | Holdout (regression after error analysis) |
| --- | --- | --- |
| Proceed / clarify / escalate | 74 / 6 / 0 | 71 / 6 / 3 |
| Class withheld (abstention) | 6 / 80 · 7.5% | 9 / 80 · 11.3% |
| Retained coverage | 92.5% | 88.7% |
| Retained band accuracy | 74 / 74 · 100% | 69 / 71 · 97.2% |
| Errors withheld / total | 0 / 0 | 9 / 11 · 81.8% |
| Class III underclass withheld | 0 / 0 | 3 / 3 escalate (HIII03, HIII15, HIII17) |
| High-confidence after gate | 18 / 18 · 100% at 22.5% | 17 / 17 · 100% at 21.2% |

The two residual holdout misses that proceed are both over-classifications (Class I device called Class II: HI11 and HI14), not Class III under-classifications; the two incorrect high-confidence predictions (HI07, HN17) are both withheld. A separate 24-case safety stress probe (`evaluation/safety_probe.jsonl`, authored after the gate was designed, so not an independent benchmark) matched the expected gate action on 24 / 24 rows: 14 proceed, 8 clarify, 2 escalate; its two dental-material traps are called Class II by the raw classifier and escalated by the gate. The probe's manual band labels are not a regulatory opinion. The gate is deterministic, first-pass triage; it does not replace review.

These labels come from the same catalogue the engine reads. Even the frozen holdout is a catalogue-grounded benchmark, not an independent clinical validation or an NMPA decision. Human regulatory labels remain the next step.

## MCP server (stdio)

The same read-only actions are also published as a public MCP server, with no key, no account and no network call:

```bash
npx -y github:zyf2492313716-cloud/devicepath
```

It speaks MCP over stdio and exposes `classify_device` and `get_precheck_state` with the same schemas as the website bridge. An external model client (`gpt-6.3-astra` via OpenDev), given only the `tools/list` output and a glucose-meter question, called `classify_device` and returned Class II · registration, catalogue 22-02-02 (transcript: [`docs/external-client-run.md`](docs/external-client-run.md)). In an MCP client, add a stdio server whose command is `npx` and arguments are `-y`, `github:zyf2492313716-cloud/devicepath`. The classifier and catalogue ship inside the package, so the server runs locally and nothing leaves the client. `npm test` starts the server and exercises initialize, tools/list and both tools. This is a local process facade, not a hosted HTTP endpoint; `agent-mcp.json` records the same contract for agent directories.

## The agentic web surface

| File | Purpose |
| --- | --- |
| `agent-manifest.json` | Networks, front agent, LLM router, peer policy, link map and registered actions |
| `devicepath.network.json` | Resolved Neuro SAN network built by the official `build_network.mjs` |
| `links.json` | Peer-network link map |
| `bridge/action-bridge.js` | Read-only actions shared with calling sites |
| `site-actions.js` | Page-local actions registered with the browser runtime |
| `mcp/server.mjs` | Public stdio MCP facade over the same bridge actions |

The network is public by design. Its instructions and tool schemas are the interoperability surface, not a confidentiality boundary. Nothing a visitor types leaves the page except the messages the visitor's own browser sends to their chosen model provider.

## Run locally

```bash
node ../agentic-web-ref/skills/agentify-website/scripts/serve_site.mjs . --port 8099
```

Open http://127.0.0.1:8099/. Rebuild the network after editing `devicepath.hocon`:

```bash
node ../agentic-web-ref/skills/agentify-website/scripts/build_network.mjs devicepath.hocon --manifest agent-manifest.json
```

There is no build step for the page itself. It is plain ES modules and a static bundle.

## Tests

```bash
npm test
```

The suite has 27 passing tests. It runs the classifier on representative Class II, Class III and out-of-scope descriptions, checks that every result carries dossier gaps and `safetyReview`, exercises the safety gate's escalate and clarify paths, covers the inbound bridge actions (`classify_device` and `get_precheck_state`) including the too-short and over-long query error paths, runs the peer-policy and read-only checks in `tests/policy.test.mjs`, and checks origin separation, denied consent and unauthorized-origin rejection in `tests/interop.test.mjs`. It runs in Node with no network access. `npm run eval` runs the 80-case development evaluation and writes `evaluation/results.json`; the frozen holdout uses `EVAL_CASES=evaluation/holdout_cases.jsonl EVAL_OUT=evaluation/holdout_results.json npm run eval`. `node evaluation/run_safety.mjs` runs the 24-case safety probe and `node evaluation/interop_probe.mjs` refreshes `docs/interop-evidence.json`.

`allowed_peers` is empty because DevicePath does not call other sites. The bridge is the other direction: `bridge/bridge-actions.js` sets `callerOrigins: ["*"]`, so another agentic site can load DevicePath as a partner and call its read-only actions. The action is stateless apart from the latest bridge call; the visitor's page and key are never loaded inside the bridge frame.

## Grounding and limits

- The classifier is a first-pass rule engine over a bundled catalogue snapshot, not a regulatory opinion. The only binding answer is a written classification opinion from NMPA or a notified body.
- DevicePath does not file registrations, estimate timelines or costs, recommend labs, or give legal advice. The network instructions tell the agent to say so plainly.
- The page needs no API key for the precheck form. The chat needs a model provider key (or an Otari connection) entered in the page's settings panel; nothing is stored server-side.
- Catalogue snapshot and rule engine are reused from the author's earlier NMPA Precheck project; the agentic website, network, actions, bridge, tests and interface were built for this challenge after 2026-11-11. The reused parts are clearly separated in `classify.js` and documented here so judges can judge the update on its own merits.

## Credits

- Specification and runtime: [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (MIT).
- Catalogue data: NMPA Medical Device Classification Catalogue snapshot bundled in `catalog.json`.
- Built by Yufeng Zhou with agent assistance for the Open Agentic Web Challenge, December 2026.
