# DevicePath evaluation

Frozen: 2026-12-31. Cases: 80, twenty in each band. Eight extra wording probes are kept separate.

## What this measures

`cases.jsonl` holds natural-language device descriptions written from named entries in the bundled NMPA Medical Device Classification Catalogue (`catalog.json`, 3,022 entries), plus consumer wellness descriptions whose intended use is explicitly non-medical. `expectedBand` comes from the catalogue class of the named entry, or `NONE` for a wellness product with no disease claim. `expectedCode` is the catalogue entry code where one entry is named.

This is a catalogue-grounded check of the rule engine, not an independent clinical validation and not an NMPA decision. The cases were written before the first run and were not edited after seeing results. The expected labels come from the same catalogue the engine reads, so the result measures whether the rules retrieve the right entry and band from that source, not whether the source itself is complete or current.

## Run

```bash
npm run eval
```

Writes `evaluation/results.json` and prints the summary.

## Results (2026-12-31)

| Measure | Result |
| --- | --- |
| Band accuracy, all 80 | 76 / 80 · 95.0% |
| Class I (20) | 17 / 20 · 85.0% |
| Class II (20) | 20 / 20 · 100% |
| Class III (20) | 20 / 20 · 100% |
| Out of scope (20) | 19 / 20 · 95.0% |
| Class III underclassified as I or II | 0 / 20 |
| Exact catalogue code | 45 / 60 · 75.0% |
| High-confidence precision | 18 / 19 · 94.7% (coverage 23.7%) |
| Claim-risk flag, 8 extra probes | 8 / 8 flags correct; 7 / 8 band correct |

## Failure analysis

Four band misses:

- `I11` 影像板 read as Class II `06-04-03`: catalogue vote is confidently wrong because the description repeats "影像板成像装置".
- `I17` 血压袖带 and `I18` 心电导联线 read as Class II monitors: the family alias for the parent device fires before the accessory entry. This is the main pattern to fix next; accessories need their own alias lane.
- `N10` 体脂秤 read as Class II `07-03-06`: the description says "不用于疾病诊断", but the wellness rule requires a wellness cue such as 健身 or 放松 and the body-fat phrase itself does not supply one.

Fifteen exact-code misses among 60 code-applicable cases:

- 7 misses are blank codes from alias rules for implants and active treatment devices (five implant cases, stents, RF ablation). The band is right; the catalogue code is not returned.
- 8 misses pick a neighbouring entry: `III12` 超声手术设备 → 超声手术设备附件, `III17` 乙肝核酸试剂 → another HBV reagent, `I11` X-ray screen, the two Class I parent-device aliases (`I17` cuff, `I18` lead wire), and the pulse-oximeter sensor and endoscope aliases (`II17`, `II11`, `II20`).

Claim-risk probes: the 8/8 flag result looks clean, but one probe (`C03`, ECG AI diagnostic software) is flagged correctly while its band drops to Class II because the catalogue match outvotes the software signal. The flag and the band are separate decisions and should not be read as one score.

## What would make it stronger

Independent expected labels from NMPA classification opinions or notified-body decisions, a second annotator, and a held-out set written by someone who has not read `classify.js`. The current 80 cases are a useful regression benchmark; they are not that independent test.
