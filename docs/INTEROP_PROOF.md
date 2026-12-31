# DevicePath interop proof

This note records where the Field Desk caller actually runs, how its origin differs from DevicePath's origin, what the runtime allows and rejects, and what is still only self-reported.

## Origins

| Role | URL | Origin | Cross-origin from DevicePath? |
| --- | --- | --- | --- |
| DevicePath (callee) | https://zyf2492313716-cloud.github.io/devicepath/ | `https://zyf2492313716-cloud.github.io` | — |
| Field Desk (cross-origin caller) | https://raw.githack.com/zyf2492313716-cloud/devicepath/52da0a5/peer/index.html | `https://raw.githack.com` | Yes, host differs |
| Field Desk (GitHub Pages mirror) | https://zyf2492313716-cloud.github.io/devicepath-fielddesk/ | `https://zyf2492313716-cloud.github.io` | No, same scheme, host and port |
| Field Desk (same-origin copy inside DevicePath) | https://zyf2492313716-cloud.github.io/devicepath/peer/ | `https://zyf2492313716-cloud.github.io` | No, same origin |

Different repository or path on `github.io` does not change the origin. The `devicepath-fielddesk` GitHub Pages repo is kept as a convenience mirror and is not counted as cross-origin evidence. The cross-origin copy is served by `raw.githack.com` from commit `52da0a5` of `zyf2492313716-cloud/devicepath` (the `fielddesk` branch was also advanced to that commit; commit-pinned URLs avoid CDN branch caching).

## Allowlist and rejections

`peer/agent-manifest.json` lists only `https://zyf2492313716-cloud.github.io` in `allowed_peers`. `peer/fielddesk.hocon` points its partner link at `https://zyf2492313716-cloud.github.io/devicepath/devicepath`.

Runtime check, written to `evaluation/interop_probe.mjs` and recorded in `docs/interop-evidence.json` (`2026-12-31T08:52:39.284Z`):

- `manifestAllowsPeer` accepts the DevicePath URL.
- Rejects `https://evil.example/devicepath/`.
- Rejects the HTTP downgrade `http://zyf2492313716-cloud.github.io/devicepath/devicepath`.
- Rejects the suffix attack `https://zyf2492313716-cloud.github.io.evil.example/devicepath/`.
- `Engine._assertAllowedPeer` throws `Policy: evil.example is not in fielddesk's allowed_peers; refusing to contact it.` before any fetch or load.
- Unit tests in `tests/interop.test.mjs` also assert that `raw.githack.com` and `zyf2492313716-cloud.github.io` are different origins while the GitHub Pages mirror is the same origin.

## Consent: allow, deny, and unknown answers

Runtime call `Engine.requestConsent` with the Field Desk origin and a `decline` hook returned `decline`, passed the info `{peerOrigin: "https://zyf2492313716-cloud.github.io", peerName: "DevicePath", request: "Class for a home-use blood glucose meter"}`, and left `rememberedApprovals: 0`. An unknown hook answer is also treated as `decline`; only `allow` or `always` proceeds, and `always` is only then remembered. Full trace: `docs/interop-evidence.json`.

The happy-path production run from the raw.githack.com copy used a real model (`claude-haiku-4-5-20251001`) and returned Class II · registration, catalogue 22-02-02, medium confidence for a home-use blood glucose meter. Screenshots: `docs/screenshots/peer-consent.png` (consent card naming `zyf2492313716-cloud.github.io`) and `docs/screenshots/peer-result.png`.

## Limits

- `raw.githack.com` is a third-party CDN mirror of a GitHub branch, not a server or domain controlled by the author. If it is down or caches an older branch commit, the same-origin GitHub Pages mirror remains available but does not exercise the consent card.
- The denied-consent and unauthorized-origin evidence is a runtime-level probe plus unit tests. It is not a manually clicked browser screenshot of the decline button; the browser path uses the same `requestConsent` hook.
- The Field Desk is the author's own caller, not an unaffiliated third-party website. This proves the published contract and runtime gate, not independent ecosystem adoption.
