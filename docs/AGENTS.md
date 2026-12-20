# CLAUDE.md — GlucoTrace (AI instructions)

Read this whole file before doing anything in this repository.

## 1. Executive summary
GlucoTrace puts CGM glucose, meals, heart rate and activity from the public CGMacros dataset on one timeline and explains each meal's
glucose response in plain language. Pipeline: **code computes → the model explains → code checks**. Every explanation sentence must cite
the computed metrics behind it; only sentences that pass the verifier are shown as fact. INFO7375 Fall 2026 capstone, author Yashika Lodh.
The question this project answers: *why should anyone believe its output?*

## 2. Required reads (in this order)
1. This file.
2. `docs/glucotrace.card.md` — what the project can and cannot verify, failure modes.
3. `docs/DATA.md` — CGMacros columns, units, subset decision.
4. `docs/METRICS.md` — the only source of truth for metric definitions.
5. `docs/ATTESTATION.md` — the verified-vs-inferred boundary.
6. The latest entries of `FRICTIONAL.md` and `RUN_LOG.md`.
Never modify anything under `fall-2026/`.

## 3. Phase gates (each has a failure path)
| Gate | Command | Pass rule | If it fails |
|---|---|---|---|
| G0 Ethics (privacy + no-key + honesty) | `pnpm check` | all PASS | stop; nothing is committed or run until fixed |
| G1 Hand-checked known answers | `pnpm tsx scripts/eval-handcheck.ts` | 10/10 meals match (±1 mg/dL, ±5 min) | stop; find whether code or hand value is wrong; never widen tolerances to pass |
| G2 Verifier rules | `pnpm test` | all verifier unit tests pass | stop; no explanations may be shown |
| G3 Planted errors | `pnpm tsx scripts/eval-planted.ts` | 100% bad caught, 0 good rejected | stop; fix verifier, add the case, rerun |
| G4 Human review | `pnpm tsx scripts/review.ts` | ≤ 1 in 10 verified sentences judged misleading (n reported) | report FAIL on the evaluation page and in the README; do not hide it |
| G5 Plausibility | `pnpm tsx scripts/plausibility.ts` | all checks PASS | stop; fix ingest/metrics; log in FRICTIONAL |

## 4. Primary stored tools
- `scripts/ingest.ts` — CGMacros subset → `data/work/glucotrace.sqlite` (provenance, rejects, EMPTY vs ERROR)
- `scripts/make-fixtures.ts` — small committed fixtures for tests
- `scripts/compute-metrics.ts` — meal metrics with reading ids
- `scripts/explain.ts --mode live|replay --limit N` — model explanations (`live` uses `claude -p`)
- `scripts/verify.ts` — sentence outcomes
- `scripts/eval-handcheck.ts`, `scripts/eval-planted.ts`, `scripts/review.ts`, `scripts/plausibility.ts` — gates
- `scripts/first-run.ts <meal_id>` — one meal end to end
- `scripts/check.ts` (`pnpm check`) — ethics gate
- `scripts/lib/runlog.ts` — every script logs through this
If a tool listed here does not exist yet: "no stored script exists" — say so; do not imitate its output by hand.

## 5. Workflow
1. Read section 2. 2. Run `pnpm check`. 3. Make the smallest change for the current step.
4. Run `pnpm test && pnpm typecheck && pnpm check`. 5. Update docs touched by the change (card and this file together).
6. Tell the user the commit message to use. One logical change per commit.

## 6. Output contract
- Every number written to `output/`, `reports/`, the database's eval tables, the API or the UI is an object `{ value, unit?, source, n? }`
  where `source` names the script + record (e.g. `"scripts/eval-planted.ts@<run id>"`) or is one of: `record`, `script-output`,
  `local-evidence`, `external-source`, `model-inference`, `your-input`, `missing`.
- Model text is always labelled `model-inference` until verified, and `verified` only by `src/core/verifier.ts`.
- Not implemented = say "not implemented yet". Never print a placeholder number.
- Sentence statuses: `verified | failed | blocked | unverified`, always with a reason.

## 7. Verification checks
- `pnpm test` and `pnpm typecheck` pass with **no network and no model** (replay mode, fixtures under `data/fixtures/`).
- `pnpm check` PASS.
- Every model call's prompt and raw response is saved under `output/model_runs/`.
- Metrics change only together with `docs/METRICS.md`.

## 8. Logging rules
- Every script run appends a dated entry to `RUN_LOG.md` and writes `reports/<script>-<timestamp>.md` via `scripts/lib/runlog.ts`
  (command, git commit, input hashes, counts, gate PASS/FAIL, outputs).
- The human writes `FRICTIONAL.md` entries (dated, as work happens). Suggest what to log; never write entries as if you were the human.

### Log template (RUN_LOG.md)
```
## <ISO timestamp> — <script> <args>
commit: <sha> · inputs: <file>=<sha256 short>
counts: <name>=<n> ...
gates: <gate>=PASS|FAIL (<reason>)
outputs: <paths>
```

## 9. Stop conditions — stop and ask the user when:
- Any gate fails, or `pnpm check` fails.
- A change would require an API key, read `ANTHROPIC_API_KEY`, or call a model other than through `claude -p`.
- More than 5 live model calls are about to run without the user having read the previous ones.
- Data from `data/raw/`, a `.sqlite` file, `.env`, or anything personal is about to be committed.
- A number would be shown without a source, or a metric definition would change without `docs/METRICS.md`.
- Anything under `fall-2026/` would change.

---

## Hard rules
- **Measured vs imported vs estimated.** Every displayed value states its unit, the device or source that produced it, and whether it was
  measured (e.g. CGM glucose), logged by a person (e.g. meal), or estimated by a device's algorithm (e.g. calories, METs, steps-derived values).
  Use the table in `docs/DATA.md`. Never describe a wearable or fitness tracker as measuring glucose, and never infer glucose from other sensors.
- **Explanations for non-experts:** plain language, units on every number, a provenance link back to the exact source rows (CGMacros file + row),
  and the relevant limitation (e.g. CGM reads interstitial fluid and lags blood glucose).
- **Validated vs future work** is always stated separately; anything not yet validated is labelled "not validated" or "future work".
- **No API key anywhere.** Live model calls: spawn `claude -p` with an explicit minimal env (PATH, HOME, USER; macOS needs USER to read the saved login). Code never reads `ANTHROPIC_API_KEY`.
- No medical advice, diagnosis, dosing, predictions or cause-and-effect wording in prompts, output or UI.
- The model receives only computed metrics with ids — never raw readings or participant identifiers.
- Raw data stays in `data/raw/` (gitignored). Committed data = small fixtures only, with CGMacros attribution (CC BY-NC-SA 4.0).
- Accessibility: keyboard reachable, visible focus, status by text not colour alone, WCAG 2.1 AA, axe clean.
- Parameterized SQL; zod on all API input; API is read-only.

## Repo layout
```
src/core   types, metrics, explainer, verifier, schema.sql
src/api    Express read-only API (better-sqlite3)
src/web    Vite + React + Zustand + Recharts
scripts/   tsx scripts (see section 4), scripts/lib/runlog.ts
docs/      DATA, METRICS, ATTESTATION, HONEST_RUN, glucotrace.card.md, portfolio/
recipes/   (optional) reusable prompts
eval/      hand_checks.json, planted_errors.json
data/      raw/ (gitignored) · work/ (gitignored) · fixtures/ (committed, small)
reports/   per-run audit reports
output/    model_runs/, handcheck/, generated artifacts
```

## JSON output convention (enforced by `pnpm check`)
Every JSON object written to `output/` or `reports/` that contains a number must also contain a `source` field
naming the script and record it came from, e.g.
`{"rise": 42, "unit": "mg/dL", "source": "scripts/compute-metrics.ts, meal 812"}`.
Model judgments use `"source": "model-inference"`; values entered by Yashika use `"source": "your-input"`.
