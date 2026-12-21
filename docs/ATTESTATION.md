# Attestation: what is verified, what is inferred

Every field and number GlucoTrace emits, with its label and where it comes from.

**Labels:** record (from the dataset) · script-output (computed by my code) · local-evidence (logs and reports
from my machine) · external-source (outside documentation) · model-inference (written by Claude) ·
your-input (my own decisions or judgments) · missing (not in the data).

## Data
| Field | Label | Comes from |
|---|---|---|
| Participant id, A1c %, A1c band | record | CGMacros bio.csv; every row keeps source_file and source_line |
| Glucose reading (mg/dL), timestamp | record | CGMacros participant CSVs, Dexcom readings only; source_file and source_line kept |
| Meal time, meal type, macros | record | CGMacros participant CSVs; source_file and source_line kept |
| Rejected rows and reasons | script-output | scripts/ingest.ts, rejects table |
| Demo subset (which ~10 participants) | script-output | scripts/ingest.ts, output/ingest-subset.json |
| Test fixture (2 participants, 2 days each) | script-output | scripts/make-fixtures.ts → data/fixtures/cgmacros-fixture.json |
| Dataset licence and description | external-source | PhysioNet CGMacros page, linked in data/fixtures/README.md (CC BY-NC-SA 4.0) |

## Metrics
| Field | Label | Comes from |
|---|---|---|
| Metric rules (windows, median baseline, 10 mg/dL settle margin, skip rules) | your-input | docs/METRICS.md, my decisions |
| Baseline, peak, time to peak, rise, no-rise flag, settle status and time | script-output | src/core/metrics.ts via scripts/compute-metrics.ts |
| Skip reason for a meal | script-output | src/core/metrics.ts |
| Peak at window end flag | script-output | src/core/explain.ts (factsFor) |

## Explanations
| Field | Label | Comes from |
|---|---|---|
| Explainer rules | your-input | docs/EXPLAINER.md, my decisions |
| Sentence text | model-inference | claude-opus-5-5 via `claude -p`, recorded in data/fixtures/explanations.json with model name and prompt hash |
| Citations on each sentence | model-inference | same recording; checked by the verifier |
| Verifier result per sentence (pass, warn, fail) | script-output | src/core/verify.ts via scripts/verify-explanations.ts → output/verify-results.json |

## Gates
| Field | Label | Comes from |
|---|---|---|
| Gate 1 hand-checked values (10 meals) | your-input | eval/hand_checks.json. I asked Claude to check my working on 5 of them; it caught two errors, which I corrected (logged in FRICTIONAL.md) |
| Gate 1 result: 10 of 10 match | script-output | scripts/eval-handcheck.ts → output/handcheck-results.json |
| Gate 3 result: 99 of 99 planted errors caught, 11 known misses | script-output | src/core/planted.ts via scripts/eval-planted.ts → output/planted-results.json |
| Gate 4 verdicts on 33 sentences | your-input | eval/review/review.json, my review, blind to the verifier |
| Gate 4 summary: 33 accurate, 0 flagged | script-output | scripts/eval-review.ts → output/review-results.json |
| Gate 5 bounds | your-input | src/core/plausibility.ts, my decisions |
| Gate 5 result: 266 audited, 0 flagged; A1c band medians | script-output | scripts/plausibility.ts → output/plausibility-results.json (medians are an observation, not a finding) |
| Judge baseline verdicts (121 items, not a gate) | model-inference | claude-opus-5-5 via `claude -p`, one run, recorded in data/fixtures/judge-baseline.json with model name and prompt hash |
| Judge baseline counts: judge 110 of 110 plants caught, verifier 99; 0 of 11 originals rejected by either | script-output | scripts/judge-baseline.ts (src/core/judge.ts) → output/judge-baseline-results.json |

## Evidence
| Field | Label | Comes from |
|---|---|---|
| Run history, counts, gates, input hashes, commit | local-evidence | RUN_LOG.md and reports/, written by scripts/lib/runlog.ts |
| Clean run and break attempts | local-evidence | docs/HONEST_RUN.md, pasted terminal output |
| Build timeline | local-evidence / your-input | FRICTIONAL.md; times from run reports, approximate times marked with ~ |

## Missing
| Field | Label | Notes |
|---|---|---|
| Food eaten beyond the log, insulin, medication, stress, illness, sleep | missing | not in the data used; the model is told to give no cause |
| CGM sensor error | missing | not modeled; readings taken as recorded |
| A second reviewer for gate 4 | missing | only my review |

## Ethics gate
Output of `pnpm check` (privacy, no-key, honesty), pasted below.
```
PASS privacy
PASS no-key
PASS honesty
check: ok — report reports/check-2026-12-20T01-52-19.450Z.md
```

## Statement
I checked this table against the code and the files it names. The labels above say what is verified
and what is inferred. Where I had help, it is logged in FRICTIONAL.md.

Signed: Yashika Lodh  Date: 2026-12-19
