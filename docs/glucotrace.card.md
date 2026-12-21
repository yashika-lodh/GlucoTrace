# GlucoTrace — human card

## Purpose
Puts one person's CGM readings and logged meals side by side, computes how glucose responded to each
meal, and has Claude explain each response in plain language. Code computes, Claude explains, code
checks: every sentence must cite the computed facts it uses, and a verifier checks every number.

## What it can verify
- Every number in an explanation equals a computed fact, with the right unit, and that fact is cited.
- No sentence uses a forbidden cause, advice or diagnosis word.
- Edge cases are stated when they apply: no rise, still rising at the window end, did not settle.
- Recordings still match today's computed facts and prompt (replay fails otherwise).
- Computed metrics are physically plausible (gate 5) and match my hand calculations (gate 1).

## What it cannot verify
- Whether a correct sentence still misleads (only my gate 4 review checks meaning).
- A cause phrased in words not on the forbidden list ("the large lunch drove this rise").
- Anything not in the data: food beyond the log, insulin, medication, stress, illness, sensor error.
- Whether a pattern matters for a person's health.

## Dependencies
- Node 22 and pnpm 10.4.1; SQLite (via the core package). Tests need nothing else.
- Python 3, make and a C++ compiler, because `better-sqlite3` is compiled during `pnpm install`. On Linux:
  `apt-get install -y python3 make g++`. Without them the install fails, and no test runs.
- Git, for `pnpm check` (it scans the files git tracks). It fails outside a git clone.
- Claude Code, logged in with my own account, only for `pnpm explain --mode live` and
  `pnpm judge-baseline --mode live`. No API key, ever.
- The CGMacros dataset (PhysioNet, CC BY-NC-SA 4.0) in data/raw/, only for `pnpm ingest`.

## Commands
| Command | Needs | What it does | Produces |
|---|---|---|---|
| `pnpm install` | internet | installs dependencies | node_modules |
| `pnpm test` | nothing | all tests on committed fixtures and recordings, no model | pass/fail |
| `pnpm check` | nothing | ethics gate: privacy, no API key, every output number has a source | reports/check-*.md |
| `pnpm verify` | nothing | check, tests, typecheck and lint together | pass/fail |
| `pnpm dev` | nothing | starts the API (port 3001) and the web app on the committed fixture | local site |
| `pnpm ingest` | data/raw | reads CGMacros, picks ~10 participants, builds the local database | data/work/glucotrace.sqlite (not committed) |
| `pnpm metrics` | database | computes every meal's metrics or skip reason | metrics table |
| `pnpm fixtures` | database | exports the small committed test slice | data/fixtures/cgmacros-fixture.json |
| `pnpm eval-handcheck` | nothing | gate 1: my hand-checked meals vs the code | output/handcheck-results.json |
| `pnpm explain --mode live` | Claude login, internet | asks Claude to explain each fixture meal and records the replies | data/fixtures/explanations.json |
| `pnpm explain --mode replay` | nothing | replays recordings, fails if facts or prompt changed | report |
| `pnpm verify-explanations` | nothing | verifier on every recorded sentence | output/verify-results.json |
| `pnpm eval-planted` | nothing | gate 3: plants known errors, verifier must catch them | output/planted-results.json |
| `pnpm export-review` / `pnpm review` | nothing | gate 4: exports sentences, then records my verdicts one by one | eval/review/review.json |
| `pnpm eval-review` | nothing | gate 4 summary, compared with the verifier | output/review-results.json |
| `pnpm plausibility` | database | gate 5: plausibility audit of every computed meal | output/plausibility-results.json |
| `pnpm judge-baseline --mode live --limit N` | Claude login, internet | baseline, not a gate: Claude judges the next N batches of gate 3 items and records the replies | data/fixtures/judge-baseline.json |
| `pnpm judge-baseline` | nothing | replays the judge recordings and compares them with the verifier; fails if items or the judge prompt changed | output/judge-baseline-results.json |

Every script logs its inputs (with hashes), counts, gates and commit to RUN_LOG.md and reports/.

## Failure modes
- **Drift.** A new live run can word things differently, and recorded replies go stale if the data,
  metrics or prompt change. Replay and the tests fail on changed facts or prompt.
- **Contract violation.** A number shown without its source. The honesty check fails on any output
  number without a `source`.
- **Verifier word-list gaps.** Causes phrased in other words pass (gate 3 shows this on purpose). The judge
  baseline caught all 11 such plants, but they repeat one sentence and the judge ran once.
- **Length counts entries, not sentences.** Two sentences inside one entry pass the 2-or-3 rule. Found by
  the judge baseline; not fixed.
- **Right number, misleading meaning.** For example, "settled" after glucose was already high and falling.
- **Window cut-off and settle threshold.** Responses still rising at 120 minutes are understated, and
  "settled" depends on a 10 mg/dL margin I chose.
- **CGM sensor error.** Not modeled.
- **Small sample.** 2 fixture participants, 11 explained meals; about 10 participants and 266 meals audited.
- **Model setup.** `claude -p` must run from a temp folder with its own system prompt and no tools; the
  prompt goes after `--` or `--tools` swallows it.

## Validated vs future work
Validated: ingest, metrics, explainer, verifier and all five gates (results in README and docs/HONEST_RUN.md).
Also built: a read-only API and a web timeline (`pnpm dev`): glucose chart with meals, each meal's facts
and cited readings, its explanation re-checked by the verifier, and the gate results. Tested with
mocked data; keyboard reachable with text labels. Future work: an axe accessibility audit, user testing.
