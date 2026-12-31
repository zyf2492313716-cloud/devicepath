# Holdout protocol and frozen manifest

This holdout set was authored on 2026-12-31 to answer the v5 review gap that the original 80 cases are a development set (the engine was patched after seeing its misses). It was written from named NMPA catalogue entries and explicit non-disease wellness product descriptions, then hashed and frozen **before the engine was run on it**.

- File: `evaluation/holdout_cases.jsonl`
- Cases: 80, twenty in each band (Class I, Class II, Class III, out of scope)
- SHA-256: `913ff38dcec4dc700953ee2fd20b4fe933d4dad17c9ff7bf4f001ad4986e2199`
- Frozen at (UTC): `2026-12-31T07:28:47Z`
- Run command: `EVAL_CASES=evaluation/holdout_cases.jsonl EVAL_OUT=evaluation/holdout_results.json npm run eval`

The 60 in-scope cases name a catalogue code from a different entry than the 60 in-scope cases in `evaluation/cases.jsonl`; the 20 out-of-scope cases are consumer wellness/fitness products not present in the development set. No case was added, removed or edited after the first engine run. The first-run result, including every failure, is stored unmodified in `evaluation/holdout_results.json`.

Interpretation: labels come from the same public catalogue snapshot the engine reads (`catalog.json`), so this measures generalisation to unseen phrasings and catalogue entries, not clinical validity. It is not a human regulatory review and not an NMPA decision.

## Post-first-run status (safety gate, 2026-12-31)

The cases and SHA-256 above were not edited. After the first run, the 11 band errors and 5 out-of-scope false-device errors were examined to design `safetyReview` (`safety-gate-v1`) in `classify.js`. The gate does not change `band`; it withholds the class for clarify or escalate. The holdout is therefore regression evidence for the gate, not an untouched benchmark for it. The raw band first-run result remains 69 / 80. The post-analysis gate result on the same holdout is 71 proceed, 6 clarify, 3 escalate, with 9 of 11 errors withheld, all 3 Class III underclass errors escalated, and both incorrect high-confidence rows withheld (`evaluation/holdout_results.json`). A 24-case safety stress probe (`safety_probe.jsonl`) was authored after the gate and is reported separately as a stress probe.
