# DevicePath

**The NMPA door, before you knock.** Describe a medical device in one sentence and get a grounded first-pass NMPA class, the closest catalogue entry, the first dossier items a reviewer opens, and a warning when your wording raises the class.

Built for the **Open Agentic Web Challenge** (Devpost, 2026–27).

Live site: https://zyf2492313716-cloud.github.io/devicepath/

![DevicePath landing page](docs/screenshots/precheck-result.png)

![A first-pass NMPA brief for a wearable ECG patch](docs/screenshots/precheck-brief.png)

![The two-agent bench answering a massage-gun question](docs/screenshots/agent-bench.png)

![DevicePath architecture: Field Desk caller, published read-only bridge, deterministic rule engine and frozen evaluation](docs/screenshots/architecture.png)

## Peer-agent demonstration

A separate caller site, **DevicePath Field Desk**, shows DevicePath being used by another agentic website rather than only by its own page. The Field Desk asks its own model to turn a plain description into one sentence, shows a consent card naming DevicePath and the request, then loads DevicePath's published network and runs its read-only bridge actions on DevicePath's origin.

- Field Desk live page (GitHub Pages, same origin as DevicePath): https://zyf2492313716-cloud.github.io/devicepath/peer/
- Cross-origin Field Desk (raw.githack production URL, tracks the `fielddesk` branch): https://raw.githack.com/zyf2492313716-cloud/devicepath/fielddesk/peer/index.html
- DevicePath live page: https://zyf2492313716-cloud.github.io/devicepath/
- Source and call path: [`peer/README.md`](peer/README.md)

On the cross-origin copy the runtime shows a consent card naming `zyf2492313716-cloud.github.io` before calling DevicePath. The CDN may show a one-time "Open the page" notice first; the page itself is static. A real run on 2026-12-31 from that copy, on a real model (`claude-haiku-4-5-20251001`), showed the consent card and returned Class II · registration, catalogue 22-02-02, medium confidence for a home-use blood glucose meter. Screenshots: [`docs/screenshots/peer-consent.png`](docs/screenshots/peer-consent.png) and [`docs/screenshots/peer-result.png`](docs/screenshots/peer-result.png).

`allowed_peers` stays empty in this root manifest because DevicePath is the callee here, not the caller; the Field Desk's own manifest lists `https://zyf2492313716-cloud.github.io` as its only allowed peer.

## What it does

- **Deterministic precheck.** A rule engine classifies a device description against a 3,022-entry snapshot of the NMPA Medical Device Classification Catalogue. No model is needed for the result.
- **Explainable brief.** Each result carries the band, the matched catalogue entry and code, a confidence level, the reason, the first dossier items, claim-wording risk, and nearby catalogue entries.
- **Consistent multi-device handling.** When one sentence names a low-risk and a high-risk device together, both the band and the displayed category follow the highest-risk trigger. For example, a blood glucose meter plus an implantable pacemaker returns Class III with the pacemaker entry, not a Class II category beside a Class III band.
- **Shareable state.** The current query lives in `?q=`; the brief can be copied as a link.
- **Two-agent bench.** A Neuro SAN network in the browser: a front concierge calls `classify_device`, then hands the result to a dossier planner that reads the brief left on the page. The visitor supplies their own model provider and key.
- **Callable by other agent sites.** The published network and its bridge share the read-only `classify_device` and `get_precheck_state` actions with any origin (the classifier reads only public catalogue data and the caller's own text).

## Evaluation

`npm run eval` runs 80 frozen catalogue-grounded cases, twenty in each band (Class I, Class II, Class III, out of scope), plus eight separate claim-risk wording probes. Cases were written on 2026-12-31 from named NMPA catalogue entries and explicit non-disease wellness uses, before the first run.

| Measure | Result |
| --- | --- |
| Band accuracy, all 80 | 80 / 80 · 100% (first run: 76 / 80) |
| Class I / II / III / out of scope | 100% / 100% / 100% / 100% |
| Class III underclassified | 0 / 20 |
| Exact catalogue code | 60 / 60 · 100% (first pass: 45 / 60; four general rule fixes brought it to 48 / 60, then named family entries closed the remaining twelve) |
| High-confidence precision | 100% at 22.5% coverage |
| Claim-risk wording probes | 8 / 8 flags correct; 7 / 8 band correct |
| Independent model annotator | 80 / 80 agreement with frozen bands, blind to labels and engine |

The first run scored 76 / 80; four band misses were then fixed with general rules (an accessory lane for cuffs, ECG lead wires and imaging plates; negation-aware handling of "not intended for disease diagnosis"), so this frozen set is now a development set, not a held-out test. A blind model annotator (`gpt-6.3-astra`, given only descriptions and a four-band rubric) was collected before those fixes and agreed with the frozen labels on 80 / 80, including all four engine misses. That checks the labels against a second implementation, not against a human regulator. One frozen label (`III17`) was corrected from `6840-01-064` to `6840-01-070` after the catalogue was re-read: `-064` is Anti-HBe, `-070` is HBV nucleic acid; the engine had already returned `-070`. Full protocol, confusion matrix, annotator details and remaining limits: [`evaluation/README.md`](evaluation/README.md), [`evaluation/second_annotator.md`](evaluation/second_annotator.md); sources and scope: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

These labels come from the same catalogue the engine reads. This is a regression benchmark, not an independent clinical validation or an NMPA decision. Human regulatory labels and a fresh held-out set are still the next step.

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

The suite runs the classifier on representative Class II, Class III and out-of-scope descriptions, checks that every result carries dossier gaps, and exercises the inbound bridge actions (`classify_device` and `get_precheck_state`) including the too-short-query error path. It runs in Node with no network access. `npm run eval` runs the frozen 80-case evaluation and writes `evaluation/results.json`.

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
