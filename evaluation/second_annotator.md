# Second annotator check

On 2026-12-31, after the frozen 80-case evaluation had been run but before the four band fixes, a second band annotation was collected from an independent model annotator: `gpt-6.3-astra` through OpenDev. The annotator received only the 80 device descriptions and a four-band rubric (Class I, II, III, or outside device scope); it received no expected labels, no engine output and no catalogue entries. It returned a band for every case.

Protocol details:

- Prompt asked for one NMPA band per description from intended use, structure, active/implanted/sterile status, IVD status and software/AI claims, and for a JSON map of id to band.
- Run in small batches because the provider's content filter rejected some batched Chinese text. Case `III13` (radiofrequency ablation for heart and liver tissue) was rejected even alone; its band was collected from an English translation, still without labels or engine output.
- Labels were saved as returned in `astra_labels.json` before any rule change was made.

Result: the annotator matched the frozen expected band on **80 / 80** cases. At that time the rule engine scored 76 / 80; on all four engine misses (`I11`, `I17`, `I18`, `N10`) the annotator sided with the frozen label, not the engine.

What this is and is not: it is a blind, independent-of-engine check that the frozen band labels are not idiosyncratic to one rule implementation. It is a model annotator, not a human regulatory reviewer and not an NMPA opinion. It does not validate the catalogue snapshot or the exact code labels.
