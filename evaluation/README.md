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

## Results (2026-12-31, after four rule fixes)

| Measure | First run | Current |
| --- | --- | --- |
| Band accuracy, all 80 | 76 / 80 · 95.0% | **80 / 80 · 100%** |
| Class I (20) | 17 / 20 · 85.0% | 20 / 20 |
| Class II (20) | 20 / 20 · 100% | 20 / 20 |
| Class III (20) | 20 / 20 · 100% | 20 / 20 |
| Out of scope (20) | 19 / 20 · 95.0% | 20 / 20 |
| Class III underclassified as I or II | 0 / 20 | 0 / 20 |
| Exact catalogue code | 45 / 60 · 75.0% | **48 / 60 · 80.0%** |
| High-confidence precision | 18 / 19 · 94.7% (coverage 23.7%) | **18 / 18 · 100%** (coverage 22.5%) |
| Claim-risk flag, 8 extra probes | 8 / 8 flags correct; 7 / 8 band correct | 8 / 8 flags; 7 / 8 band |

**Read the 100% with care.** The four first-run band misses were fixed after seeing them: an accessory lane for blood-pressure cuffs, ECG lead wires and imaging plates, and negation-aware handling of "not intended for disease diagnosis". Those are general rules, not id checks, but this 80-case set is now a development set rather than a held-out test. A fresh held-out set is still needed before claiming general accuracy.

## Independent second annotator

Before those four rule fixes, a model annotator (`gpt-6.3-astra` via OpenDev) labeled all 80 descriptions with only a four-band rubric: no expected labels, no engine output and no catalogue entries. It matched the frozen band on **80 / 80**, and on all four engine misses it sided with the frozen label. One case (`III13`) was labeled from an English translation because the provider's content filter rejected the Chinese text. Protocol and limits: [`second_annotator.md`](second_annotator.md); raw labels: [`astra_labels.json`](astra_labels.json). This is a blind, independent-of-engine check by a model, not a human regulatory review.

## Remaining exact-code misses

Twelve of 60 code-applicable cases still miss the exact code:

- 7 return a blank code from the implant/active-treatment alias lane (five implant cases, stents, RF ablation). The band is right; the catalogue code is not returned.
- 5 pick a neighbouring entry: `III12` 超声手术设备 → 超声手术设备附件, `III17` 乙肝核酸试剂 → another HBV reagent, `II11` 内窥镜用活检袋 → endoscope, `II17` 脉搏血氧传感器 → oximeter, `II20` 内窥镜用套扎器 → endoscope.

Claim-risk probes: the 8/8 flag result looks clean, but one probe (`C03`, ECG AI diagnostic software) is flagged correctly while its band drops to Class II because the catalogue match outvotes the software signal. The flag and the band are separate decisions and should not be read as one score.

## What would make it stronger

Expected labels from human regulatory reviewers or NMPA classification opinions, a held-out set written by someone who has not read `classify.js`, and a regulatory-council check of the catalogue snapshot date and entries.
