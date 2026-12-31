# Threat model: DevicePath and the Field Desk caller

This document states what the agentic surface trusts, what it does not, and which claims have executable checks. It was added after the v5 blind review asked for the consent and allowlist boundary to be tested instead of asserted.

## Assets and trust boundaries

| Boundary | What crosses it | Trust |
| --- | --- | --- |
| Visitor browser -> DevicePath page | A device description typed in the precheck form | Untrusted text; the rule engine treats it as data |
| Visitor browser -> visitor's chosen LLM provider | The chat messages and the visitor's own provider key | The key stays in the page's memory and goes only to the selected provider; DevicePath runs no server |
| DevicePath page -> `bridge/action-bridge.html` | Read-only `classify_device` and `get_precheck_state` calls | The bridge frame runs on DevicePath's own origin and has no page UI, no visitor key and no chat history |
| Field Desk -> DevicePath | One approved request sentence and the returned precheck brief | Field Desk's manifest lists only `https://zyf2492313716-cloud.github.io`; the runtime checks that list before loading DevicePath and before showing consent |

## What an arbitrary origin can and cannot do

DevicePath's bridge declares `callerOrigins: ["*"]` on purpose: it is a public read-only callee, and the challenge asks for actions other sites can call without a shared secret. A hostile site that embeds `bridge/action-bridge.html` in a hidden frame can:

- call `classify_device` with its own text (the same function the public page already runs);
- read back the result of the call it just made through `get_precheck_state`.

It cannot:

- read the visitor's page state, provider key, chat history or anything the visitor typed on DevicePath's own page — the bridge frame loads only `bridge/bridge-actions.js` and `classify.js`, not the page app;
- write anything or trigger any action with a side effect, because every bridge action has `effect: "read"`;
- pass an unbounded payload, because the schema caps `text` at 1,200 characters (enforced in both the schema and `execute`);
- reuse a request ID or run concurrent executions on one port, because the bridge rejects duplicates and serialises calls.

A malicious caller can still consume CPU in the visitor's browser with repeated calls. That is a nuisance risk, not a data exposure; there is no server to rate-limit.

## Field Desk consent and peer allowlist

Field Desk is the caller, so its `allowed_peers` is the access-control list. `runtime/engine.js` exports `manifestAllowsPeer`, and `tests/policy.test.mjs` checks:

- `https://zyf2492313716-cloud.github.io/devicepath/` is allowed by `peer/agent-manifest.json`;
- `https://evil.example/devicepath/`, an HTTP downgrade and a suffix attack such as `...github.io.evil.example` are rejected;
- the root DevicePath manifest declares no allowed peers because it does not call any.

In the live UI, the runtime calls the visitor's consent hook before a cross-origin peer request. Only `allow` or `always` proceeds; `decline` returns without calling the peer and the Field Desk network receives `cancelled`. This path is covered by the runtime's own code and by the recorded run in `peer/README.md`, not by a headless browser test in this repository.

## What is not covered

- There is no hosted HTTP MCP endpoint. The public MCP server is a local stdio process (`npx -y github:zyf2492313716-cloud/devicepath`), so there is no server-side authentication, rate limiting or audit log to threat-model.
- The Field Desk app is a first-party demonstration, not an unaffiliated third-party consumer. A hostile-origin test proves the policy check, not ecosystem adoption. Origin layout, denied-consent trace and the raw.githack.com vs same-origin GitHub Pages distinction are recorded in [`INTEROP_PROOF.md`](INTEROP_PROOF.md).
- The catalogue and rule engine are public; none of the data is confidential. The threat model protects the visitor's browser state and provider key, not the catalogue.
