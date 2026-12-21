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
| G1 Hand-checked known answers | `pnpm eval-handcheck` (also runs in `pnpm test`) | 10/10 meals match (±1 mg/dL, ±5 min, settle status exact) | stop; find whether code or hand value is wrong; never widen tolerances to pass |
| G2 Verifier rules | `pnpm test`, then `pnpm verify-explanations` | all verifier unit tests pass; every recorded explanation passes | stop; no explanations may be shown |
| G3 Planted errors | `pnpm eval-planted` (also in `pnpm test`) | 100% of planted errors caught and every original passes; cause-in-other-words plants are known misses, reported and not counted | stop; fix verifier, add the case, rerun |
| G4 Human review | `pnpm export-review`, then `pnpm review` (human only), then `pnpm eval-review` | ≤ 1 in 10 verifier-passed sentences judged misleading or wrong (n reported) | report FAIL on the evaluation page and in the README; do not hide it |
| G5 Plausibility | `pnpm plausibility` | 0 computed meals flagged | stop; fix ingest/metrics; log in FRICTIONAL |

Status (2026-12-19): all gates pass. G1 10/10; G3 99/99 with 11 known misses; G4 0 of 33 flagged; G5 266 meals audited, 0 flagged.
Baseline (2026-12-20, not a gate): Claude as a judge on the 121 gate 3 items caught 110 of 110 plants (the verifier 99) and rejected 0 of 11 originals; one run.

## 4. Primary stored tools
- `scripts/ingest.ts` — CGMacros subset → `data/work/glucotrace.sqlite` (provenance, rejects, EMPTY vs ERROR)
- `scripts/make-fixtures.ts` — small committed fixtures for tests
- `scripts/compute-metrics.ts` — meal metrics with reading ids
- `scripts/explain.ts --mode live|replay --limit N` (`pnpm explain`) — model explanations; `live` calls `claude -p` through
  `scripts/lib/claude.ts` and records to `data/fixtures/explanations.json`; `replay` makes no model call
- `scripts/verify-explanations.ts` (`pnpm verify-explanations`) — verifier on every recorded sentence
- `scripts/eval-handcheck.ts`, `scripts/eval-planted.ts`, `scripts/export-review.ts`, `scripts/eval-review.ts`,
  `scripts/plausibility.ts` — gates (each has a `pnpm` script of the same name)
- `scripts/export-handcheck.ts` — exports meals for the blind hand-check
- `scripts/review.ts` (`pnpm review`) — the human's gate 4 verdict helper; only the human runs it
- `scripts/judge-baseline.ts --mode live|replay --limit N` (`pnpm judge-baseline`) — baseline, not a gate: Claude judges
  the gate 3 items (`src/core/judge.ts`); `live` records to `data/fixtures/judge-baseline.json` (needs `--limit`,
  one `claude -p` call per batch); `replay` makes no model call and writes `output/judge-baseline-results.json`
- `scripts/lib/claude.ts` — the only place a model is called: temp folder, minimal env, `--system-prompt`, `--tools ""`, prompt after `--`
- `src/api/app.ts` (`pnpm dev`) — read-only API over the committed fixture; `src/web` — timeline UI
- `scripts/first-run.ts` — not built (future work)
- `scripts/check.ts` (`pnpm check`) — ethics gate
- `scripts/lib/runlog.ts` — every script logs through this
If a tool listed here does not exist yet: "no stored script exists" — say so; do not imitate its output by hand.

## 5. Workflow
1. Read section 2. 2. Run `pnpm check`. 3. Make the smallest change for the current step.
4. Run `pnpm test && pnpm typecheck && pnpm check`. 5. Update docs touched by the change (card and this file together).
6. Tell the user the commit message to use. One logical change per commit.

## 6. Output contract
- Every JSON object written to `output/` or `reports/` that contains a number also has a `source` field naming the script and
  record, or one of: `record`, `script-output`, `local-evidence`, `external-source`, `model-inference`, `your-input`, `missing`
  (see the JSON output convention below; enforced by `pnpm check`). The API follows the same rule, checked by its tests.
- Model text is always labelled `model-inference` until verified, and `verified` only by `src/core/verify.ts`.
- Not implemented = say "not implemented yet". Never print a placeholder number.
- Verifier result per explanation: pass or fail; each issue is `fail` or `warn`, with a rule and a reason. Skipped meals are
  never sent to the model and show the code's skip reason instead.

## 7. Verification checks
- `pnpm test` and `pnpm typecheck` pass with **no network and no model** (replay mode, fixtures under `data/fixtures/`).
- `pnpm check` PASS.
- Every live model call's raw response is saved in `data/fixtures/explanations.json` with the model name, session id, the facts
  sent and a hash of the system prompt. The full prompt is `EXPLAINER_SYSTEM_PROMPT` plus `buildPrompt(facts)` in
  `src/core/explain.ts`. Replay fails if the facts or the prompt change.
- Judge-baseline calls are saved the same way in `data/fixtures/judge-baseline.json` (batch, item ids and hashes, raw
  reply, model, session id, prompt hash). The prompt is `JUDGE_SYSTEM_PROMPT` plus `buildJudgePrompt(batch)` in
  `src/core/judge.ts`. Replay fails if an item or the judge prompt changes. Judge verdicts are `model-inference`.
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
  and the relevant limitation (e.g. CGM reads interstitial fluid and lags blood glucose). The recorded text carries plain
  language and units; the UI shows the provenance (reading sources in the readings table, the meal's source row) and the
  CGM-lag note in the meal panel. An axe audit has not been run yet.
- **Validated vs future work** is always stated separately; anything not yet validated is labelled "not validated" or "future work".
- **No API key anywhere.** Live model calls: spawn `claude -p` with an explicit minimal env (PATH, HOME, USER; macOS needs USER to read the saved login). Code never reads `ANTHROPIC_API_KEY`.
- No medical advice, diagnosis, dosing, predictions or cause-and-effect wording in prompts, output or UI.
- Never edit `eval/hand_checks.json` or `eval/review/review.json`: they are Yashika's own answers (`your-input`).
- The model receives only computed metrics with ids — never raw readings or participant identifiers.
- Raw data stays in `data/raw/` (gitignored). Committed data = small fixtures only, with CGMacros attribution (CC BY-NC-SA 4.0).
- Accessibility: keyboard reachable, visible focus, status by text not colour alone, WCAG 2.1 AA, axe clean.
- Parameterized SQL; zod on all API input; API is read-only.

## Repo layout
```
src/core   types, metrics, explain, verify, planted, plausibility, fixtures, schema
src/api    Express read-only API (better-sqlite3)
src/web    Vite + React + Zustand + Recharts
scripts/   tsx scripts (see section 4), scripts/lib/runlog.ts
docs/      DATA, METRICS, ATTESTATION, HONEST_RUN, glucotrace.card.md, portfolio/
recipes/   (optional) reusable prompts
eval/      hand_checks.json, handcheck/ (blind export), review/ (gate 4 verdicts)
data/      raw/ (gitignored) · work/ (gitignored) · fixtures/ (committed, small; includes explanations.json)
reports/   per-run audit reports
output/    gate results (handcheck, verify, planted, review, plausibility), ingest subset
```

## JSON output convention (enforced by `pnpm check`)
Every JSON object written to `output/` or `reports/` that contains a number must also contain a `source` field
naming the script and record it came from, e.g.
`{"rise": 42, "unit": "mg/dL", "source": "scripts/compute-metrics.ts, meal 812"}`.
Model judgments use `"source": "model-inference"`; values entered by Yashika use `"source": "your-input"`.
