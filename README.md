# GlucoTrace

**Meal-by-meal glucose explanations you can check.** GlucoTrace computes how a person's glucose responded
to each logged meal, has Claude explain each response in plain language, and then checks every sentence
in code. Every number must equal a computed fact, every sentence must cite the facts it uses, and the
explanation may give no cause, advice or diagnosis.

**code computes → Claude explains → code checks**

INFO7375 Fall 2026 capstone · Yashika Lodh · data: CGMacros (PhysioNet)

---

## 1. How to run it

### Install

Tested with Node 22 and pnpm 10.4.1 on macOS, and in a clean Linux container (`node:22-slim`). The
`better-sqlite3` package is compiled during install, so it needs Python 3, make and a C++ compiler. macOS has
them with the Xcode command line tools; on Debian or Ubuntu run
`sudo apt-get install -y python3 make g++` first. `pnpm check` and `pnpm verify` read `git ls-files`, so run
them in a git clone. From a fresh clone:

```bash
git clone https://github.com/yashika-lodh/GlucoTrace.git
cd GlucoTrace
pnpm install
pnpm test     # all tests on committed fixtures and recorded model replies: no model, no internet
pnpm check    # ethics gate: privacy, no API key, every output number has a source
pnpm verify   # check + tests + typecheck + lint
```

### Tests

`pnpm test` runs 230 tests in four packages (core 199, web 7, scripts 13, API 11; counts from
2026-12-20). They cover the metrics, the verifier, the recorded-reply replay (it fails if the
facts or the prompt changed), the recorded judge-baseline replay, gate 1 (hand-checked meals) and gate 3 (planted errors), the ethics checks,
the read-only API and the web page. They need no model, no internet and no raw data. Every script run
appends an entry to `RUN_LOG.md` and writes `reports/<script>-<timestamp>.md`, so a clone shows
`RUN_LOG.md` as changed after running the gates.

### Usage

Replay the gates on committed data (no model, no internet, no raw data):

```bash
pnpm explain --mode replay     # recorded explanations; fails if facts or prompt changed
pnpm verify-explanations       # verifier on every recorded sentence
pnpm eval-handcheck            # gate 1
pnpm eval-planted              # gate 3
pnpm eval-review               # gate 4 summary
```

To browse it, run `pnpm dev` and open the web address it prints (the API runs on port 3001).

**Only two steps need a model and internet:** `pnpm explain --mode live` and
`pnpm judge-baseline --mode live --limit N`. They call Claude through Claude Code's headless mode
(`claude -p`) with your own Claude login, and record every reply so tests replay them offline. There is **no API key** anywhere in
this project.

**Steps that need the raw dataset:** `pnpm ingest`, `pnpm metrics` and `pnpm plausibility`. Download
CGMacros from PhysioNet (open access, about 627 MB) with the commands in `docs/DATA.md`, "How to get the data". Raw data and the local
database are gitignored and never committed.

## 2. How I validated it

Five gates, each with a command and a failure path (`docs/AGENTS.md`, section 3). Results from my
runs, with every count in `output/` and `RUN_LOG.md`:

| Gate | What it checks | Result |
|---|---|---|
| 1 · Hand-check | I computed 10 meals by hand from `docs/METRICS.md`; the code must match | **10 of 10** match (±1 mg/dL, ±5 min) |
| 2 · Verifier | every recorded sentence checked in code | **11 of 11** explanations pass (33 sentences, 5 warnings) |
| 3 · Planted errors | 9 kinds of known errors planted in every explanation | **99 of 99** caught; 11 known misses shown on purpose |
| 4 · Human review | I reviewed every sentence, blind to the verifier | **0 of 33** judged misleading or wrong |
| 5 · Plausibility | every computed meal in the full database | **266** meals audited, **0** flagged |

The 11 known misses in gate 3 are a cause written in other words ("The large lunch drove this rise."),
which the verifier's word list can't catch. That's why gate 4 is a human review. Break attempts, a clean
run with pasted output and the limits are in `docs/HONEST_RUN.md`. What is verified and what is inferred,
field by field, is in `docs/ATTESTATION.md`.

### Baseline: Claude as a judge (not a gate)

To test the alternative I rejected, Claude judged the same 121 items as gate 3 (11 recorded explanations
and their 110 planted errors) under the same five rules, 11 items per call, never two versions of one meal
in a call (`pnpm judge-baseline`; replies recorded in `data/fixtures/judge-baseline.json`).

| | Verifier (code) | Claude as judge |
|---|---|---|
| 9 kinds of planted error (99) | **99** caught | **99** caught |
| Cause in other words (11) | **0** caught (known limit) | **11** caught |
| Correct originals rejected (11) | **0** | **0** |

What this does and does not show: the 11 cause-in-other-words plants are one sentence repeated, so this is
one paraphrase caught 11 times, not paraphrases in general. The judge ran once, and its answers can change
between runs; the verifier's cannot. The judge also found a verifier gap: in 10 of the 11 it noted the plant
makes four sentences, because the verifier counts sentence entries, not sentences (`docs/EXPLAINER.md`,
Baseline). Counts in `output/judge-baseline-results.json`.

### One worked example

Meal `CGMacros-004 2023-09-12T13:29` (from the committed fixture):

| Fact | Value | Label |
|---|---|---|
| baseline (median, 30 min before) | 97 mg/dL | script-output from CGM readings (record) |
| peak (highest, 2 h after) | 153 mg/dL | script-output |
| time to peak | 55 minutes | script-output |
| rise | 56 mg/dL | script-output |
| settle | settled, 100 minutes | script-output |

Claude's explanation (model-inference, recorded in `data/fixtures/explanations.json`):

> Glucose rose from a baseline of 97 mg/dL to a peak of 153 mg/dL, a rise of 56 mg/dL. [baseline, peak, rise]
> The peak came 55 minutes after the meal. [timeToPeakMin]
> Glucose settled back near baseline 100 minutes after the meal. [settleStatus, settleMin]

Verifier: **PASS**. Every number equals a cited fact, with units; no forbidden words; length 3.
Each metric keeps the ids of the readings it came from, and each reading keeps its CGMacros file and row.

## 3. Why these decisions

- **Verifier first, in code.** An AI judging AI output can share the same mistake. A deterministic
  verifier gives the same answer every time and can be tested with planted errors. I ran the rejected
  option as a baseline: Claude as a judge matched the verifier on every planted error and also caught the
  paraphrased cause it misses (one run, one paraphrase). So a judge looks useful as a second check on
  meaning, which is future work, not a replacement. *Rejected as the only check:* an LLM-as-judge.
- **`claude -p` with my own login, no API key.** It's a course requirement, and it keeps secrets out of the
  repo. It runs from a temp folder with a fixed system prompt, no tools and a minimal environment, so the
  model sees only one meal's computed numbers. *Rejected:* the Anthropic SDK with a key.
- **Recorded replies, replayed in tests.** Tests can't depend on a model or the internet, and recordings
  make every explanation reproducible. Replay fails if the facts or the prompt change.
- **SQLite.** A clean machine needs no server or account. *Rejected:* Neon/Postgres, my first plan.
- **No causes at all.** The data has meal times but the model gets no meal contents, so no cause can be
  supported. Explanations describe the numbers only.
- **Every output number has a source.** Enforced by `pnpm check`; it caught my own unsourced output once.

## Validated vs future work

**Validated:** ingest with provenance, meal metrics, the explainer, the verifier and all five gates.
**Also built (tested, not formally validated):** a read-only API and a web timeline (`pnpm dev`) showing
each meal's facts, cited readings and re-verified explanation.
**Future work:** an LLM judge as a second check after the verifier (baseline run once, above), counting
real sentences in the length rule, an axe accessibility audit, a second human reviewer, CGM sensor error, and a larger
sample (2 fixture participants; about 10 overall).

## More

- Live case study: https://www.yashikalodh.com/projects/glucotrace
- `docs/portfolio/glucotrace-case-study.md`: portfolio case study for a hiring manager
- `docs/glucotrace.card.md`: what it can and cannot verify, commands, failure modes
- `docs/METRICS.md` · `docs/EXPLAINER.md` · `docs/DATA.md`: definitions and rules (my decisions)
- `docs/HONEST_RUN.md` · `docs/ATTESTATION.md`: evidence and the verified/inferred boundary
- `FRICTIONAL.md`: dated build log, including where Claude helped · `RUN_LOG.md`: every script run

## AI use

- **In the product:** Claude writes the explanation text through `claude -p` with my own login. It sees only
  one meal's computed facts, and every sentence is checked by `src/core/verify.ts` before it is shown as fact.
  Each reply is recorded in `data/fixtures/explanations.json` with the model name, session id and prompt hash.
- **In building it:** I made the product and metric decisions, wrote the monorepo scaffold, computed the
  gate 1 meals and reviewed all 33 sentences for gate 4 myself. Most of the code and docs were written from
  Claude's step-by-step instructions, and I ran and checked every step. `FRICTIONAL.md` records who did what,
  entry by entry.

## Data and license

- **Data:** CGMacros (PhysioNet), licensed **CC BY-NC-SA 4.0**. The committed fixture is a small subset,
  with attribution, changes and licence in `data/fixtures/README.md`. Non-commercial use only.
- **Code:** MIT, see `LICENSE`.
- Not medical advice. GlucoTrace describes numbers; it does not diagnose or recommend anything.
