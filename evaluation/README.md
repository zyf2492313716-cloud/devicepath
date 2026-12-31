# DevicePath evaluation

Frozen: 2026-12-31. Cases: 80, twenty in each band. Eight extra wording probes are kept separate.

## What this measures

`cases.jsonl` holds natural-language device descriptions written from named entries in the bundled NMPA Medical Device Classification Catalogue (`catalog.json`, 3,022 entries), plus consumer wellness descriptions whose intended use is explicitly non-medical. `expectedBand` comes from the catalogue class of the named entry, or `NONE` for a wellness product with no disease claim. `expectedCode` is the catalogue entry code where one entry is named.

This is a catalogue-grounded check of the rule engine, not an independent clinical validation and not an NMPA decision. The expected labels come from the same catalogue the engine reads, so the result measures whether the rules retrieve the right entry and band from that source, not whether the source itself is complete or current.

## Run

```bash
npm run eval
npm run eval:annotator
```

`eval` writes `evaluation/results.json`; `eval:annotator` compares the independent model labels in `astra_labels.json` against the frozen labels and the current engine.

## Results (2026-12-31, after band, family-entry and label fixes)

| Measure | First run | Current |
| --- | --- | --- |
| Band accuracy, all 80 | 76 / 80 · 95.0% | **80 / 80 · 100%** |
| Class I (20) | 17 / 20 · 85.0% | 20 / 20 |
| Class II (20) | 20 / 20 · 100% | 20 / 20 |
| Class III (20) | 20 / 20 · 100% | 20 / 20 |
| Out of scope (20) | 19 / 20 · 95.0% | 20 / 20 |
| Class III underclassified as I or II | 0 / 20 | 0 / 20 |
| Exact catalogue code | 45 / 60 · 75.0% | **60 / 60 · 100%** (48 / 60 after the band fixes; remaining twelve closed by named family rules) |
| High-confidence precision | 18 / 19 · 94.7% (coverage 23.7%) | **18 / 18 · 100%** (coverage 22.5%) |
| Claim-risk flag, 8 extra probes | 8 / 8 flags correct; 7 / 8 band correct | 8 / 8 flags; 7 / 8 band |

**Read the 100% with care.** The four first-run band misses were fixed after seeing them: an accessory lane for blood-pressure cuffs, ECG lead wires and imaging plates, and negation-aware handling of "not intended for disease diagnosis". Those are general rules, not id checks, but this 80-case set is now a development set rather than a held-out test. The frozen holdout below is the generalization number; an author-independent holdout is still needed.

## Independent second annotator

Before those four rule fixes, a model annotator (`gpt-6.3-astra` via OpenDev) labeled all 80 descriptions with only a four-band rubric: no expected labels, no engine output and no catalogue entries. It matched the frozen band on **80 / 80**, and on all four engine misses it sided with the frozen label. One case (`III13`) was labeled from an English translation because the provider's content filter rejected the Chinese text. Protocol and limits: [`second_annotator.md`](second_annotator.md); raw labels: [`astra_labels.json`](astra_labels.json). This is a blind, independent-of-engine check by a model, not a human regulatory review.

## Exact-code misses closed

The remaining twelve code misses were closed on 2026-12-31. Eleven were generic family entries placed ahead of broader matches: endoscope biopsy bag `06-16-06`, endoscope ligator `02-15-23`, pulse-oximetry sensor `07-10-04`, hip `13-04-01` and knee `13-04-02` prostheses, vascular stent `13-07-02`, pacemaker `12-01-01`, defibrillator `12-01-02`, ultrasonic surgical device `01-01-01` (with attachment `01-01-03` and ablation `01-03-02` kept separate), and RF ablation `01-03-02`. The last failure was not an engine miss: case `III17` had frozen `6840-01-064` (Anti-HBe) against a description of an HBV nucleic-acid test, while the catalogue's `6840-01-070` is the HBV nucleic-acid reagent. The engine had already returned `-070`; the frozen label was corrected to `-070` and the note records why.

Claim-risk probes: the 8/8 flag result looks clean, but one probe (`C03`, ECG AI diagnostic software) is flagged correctly while its band drops to Class II because the catalogue match outvotes the software signal. The flag and the band are separate decisions and should not be read as one score.

## Frozen holdout (first run, 2026-12-31)

`holdout_cases.jsonl` is a second 80-case set, twenty per band, written before its first run and frozen with SHA-256 `913ff38dcec4dc700953ee2fd20b4fe933d4dad17c9ff7bf4f001ad4986e2199` (`HOLDOUT_PROTOCOL.md` records the freeze time and rules). It was hashed and frozen before the first run and the raw band results below are unchanged. After the first run its errors were examined to design the safety gate, so use it as regression evidence for the gate, not as an untouched test. First run with `EVAL_CASES=evaluation/holdout_cases.jsonl EVAL_OUT=evaluation/holdout_results.json npm run eval`:

| Measure | First run |
| --- | --- |
| Band accuracy, all 80 | 69 / 80 · 86.3% |
| Class I | 17 / 20 |
| Class II | 20 / 20 |
| Class III | 17 / 20 |
| Out of scope | 15 / 20 |
| Class III underclassified as I or II | 3 / 20 · 15% (HIII03, HIII15, HIII17) |
| Exact catalogue code | 48 / 60 · 80.0% |
| High-confidence precision | 17 / 19 · 89.5% (coverage 23.75%) |
| Out-of-scope wellness items called devices | 5 / 20 |

The three undercalled Class III cases are a gene sequencer (called Class II), a patellar claw (called Class I), and a 3D-printed dental ceramic (called Class II). The five out-of-scope misses are yoga wheel, yoga brick, sports headband, water flosser and electric toothbrush. The full rows and 18 detailed mismatches are in `holdout_results.json`. This is the honest generalization number; the 80/80 development score should not be quoted as held-out accuracy.

The holdout set contains no claim-risk-positive rows, so `claimRiskFlag` in `holdout_results.json` is empty by construction; that is not a missing calculation. Claim-risk flagging is evaluated only by the separate eight-probe file (`claim_risk_probe.jsonl`), reported under `claimRiskProbe`: 8/8 flags correct and 7/8 bands correct. Do not read the empty holdout flag field as a recall failure.

## Safety gate (2026-12-31, after the v5 review)

`classify.js` now returns `safetyReview` (`policyVersion: "safety-gate-v1"`). It does not change `band`; it adds `action` (`proceed` | `clarify` | `escalate`), `withholdClass`, `requiredAction`, `triggers`, `reasons` and `question`. The agent instructions and the page banner require the band to be treated as unresolved and block `dossier_planner` when `withholdClass` is true.

How it was built: after the first holdout run, its 11 band errors and 5 wellness false-device errors were used to design general safety triggers (high-risk wording below Class III, custom dental material below Class III, accessory wording, wellness/hygiene with no disease claim, a high-risk competing candidate at low confidence, and a diagnostic software claim below Class III). That means the holdout is **no longer untouched**; it is regression evidence for the gate, and the raw classifier bands were not changed.

| Measure | Development set | Holdout, gate regression |
| --- | --- | --- |
| Proceed / clarify / escalate | 74 / 6 / 0 | 71 / 6 / 3 |
| Withheld / abstention rate | 6 / 80 · 7.5% | 9 / 80 · 11.3% |
| Retained coverage | 92.5% | 88.7% |
| Retained band accuracy | 74 / 74 · 100% | 69 / 71 · 97.2% |
| Errors withheld / total | 0 / 0 | 9 / 11 · 81.8% |
| Class III underclass | 0 / 0 | 3 / 3 escalated (HIII03, HIII15, HIII17) |
| High-confidence after gate | 18 / 18 · 100% at 22.5% | 17 / 17 · 100% at 21.2% |

Residual holdout errors that proceed: HI11 and HI14, both Class I called Class II (over-classification, not Class III under-classification). Both incorrect high-confidence rows (HI07, HN17) are withheld. The 24-case safety stress probe (`evaluation/safety_probe.jsonl`, `evaluation/safety_probe_results.json`) was authored after the gate; it matched the expected gate action on 24 / 24 rows (14 proceed, 8 clarify, 2 escalate) and its manual band labels matched 14 / 22. It is a stress probe, not an independent benchmark.

## What would make it stronger

Expected labels from human regulatory reviewers or NMPA classification opinions, a holdout written by someone who has not read `classify.js` (this one was written in the same session, so it is frozen but not author-independent), and a regulatory-council check of the catalogue snapshot date and entries.
