# Data sources and scope

## Catalogue

`catalog.json` is a 3,022-entry snapshot of the NMPA Medical Device Classification Catalogue. Each entry carries a code, name, class and the catalogue's structure and intended-use text. It was bundled for the author's earlier NMPA Precheck project and is reused unchanged here.

The snapshot is public regulatory catalogue data. It is a snapshot, not a live feed; entries and class decisions can change after it was taken. DevicePath does not fetch the current catalogue at runtime and does not claim that this snapshot is the current official register.

## Rule engine

`classify.js` is the reused first-pass rule engine. It combines explicit signals (IVD, implant, active treatment, wellness, software), product-family aliases and a bigram overlap vote over the catalogue. Every result names its source: `ivd-rule`, `implant-rule`, `active-rule`, `wellness-rule`, `family`, `catalogue`, `catalogue-unanimous` or `catalogue-override`.

## Evaluation cases

`evaluation/cases.jsonl` was written on 2026-12-31 from named catalogue entries and explicit consumer-wellness intended uses, and is now a development set after four band fixes. `evaluation/holdout_cases.jsonl` is a separate 80-case frozen holdout (SHA-256 `913ff38dcec4dc700953ee2fd20b4fe933d4dad17c9ff7bf4f001ad4986e2199`) run once without tuning; its first result is 69/80 band accuracy and 48/60 exact code. `evaluation/claim_risk_probe.jsonl` holds eight separate wording probes. See `evaluation/README.md` for the protocol, both results and failure analysis.

The expected labels are catalogue-grounded, not independent NMPA opinions. Treat both sets as catalogue-grounded benchmarks for retrieval and banding, quote the frozen holdout as the generalization number, and read the failure section before quoting any headline number.

## What DevicePath does not do

- It does not file registrations, estimate timelines or costs, recommend labs, or give legal advice.
- A first-pass band is not a regulatory opinion. The binding answer is a written classification opinion from NMPA or a notified body.
- It does not send visitor text to a server. The chat sends text to the model provider the visitor chooses with their own key; the precheck form runs locally.
