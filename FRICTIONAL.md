# FRICTIONAL — GlucoTrace capstone build (dated log)

The planning and pitch-film log (2026-10-24 and 2026-11-24) is in
`fall-2026/yashika-l/final-project-film/FRICTIONAL.md`. This file covers the build.

## 2026-12-14

Date: 2026-12-14
What I tried and expected: Start the build from my Neon Postgres plan, expecting to reuse the Neon project I had already set up.
What happened: The capstone brief requires no API key and a clean-machine run from the README, so a hosted database needing credentials would not work. Neon's setup had also added files to the repo, including .env.local, and I committed on a recreated old branch name.
What I did next: Switched to SQLite and to `claude -p` with recorded replies, removed the Neon files after checking .env.local was never committed, and fixed the branch so all work is on contrib/yashika-l-verified-explanations.
Who contributed what: Claude (chat) rewrote my build guide and instructions file for the new plan; I made the decisions and ran every command.
What I understand now: A clean-machine requirement rules out anything that needs credentials, so the data and tests have to work from the repo alone.
Evidence: entries below; commit 1 (gitignore, Neon files removed); branch contrib/yashika-l-verified-explanations.

### Plan changes
- **~6:35 PM — Capstone brief posted.** Requirements that changed my plan: no API key anywhere; the project must install
  and run its tests on a clean Linux machine from the README; every number must trace to a record or be labeled a judgment.
- **~6:40 PM — Model calls via `claude -p`.** Explanations will be generated through Claude Code with my Northeastern
  login. Tests replay recorded responses so they run with no model and no internet.
- **~6:40 PM — Postgres → SQLite.** I had planned Neon Postgres and already created a Neon project. Switched to SQLite
  because the grader's clean-machine run has no database credentials. Deployment moved from required to extra.

### Setup problems
- **~7:05 PM — Neon files in the repo.** Neon's setup added neon.ts, package.json, package-lock.json, .neon and
  .env.local. Removed them; checked git history: .env.local was never committed, so no credentials leaked.
- **~7:10 PM — Branch mix-up.** Renamed my branch to contrib/yashika-l-verified-explanations, then re-ran a
  `git checkout -b` that recreated the old name, and committed there. Fixed by deleting the empty local branch and
  renaming the current one. All work now on one branch.

## 2026-12-15

Date: 2026-12-15
What I tried and expected: Confirm that `claude -p` would use my Northeastern login rather than an API key.
What happened: `echo $ANTHROPIC_API_KEY` printed nothing, so no key was set on my machine.
What I did next: Kept the login-only approach; the no-key rule later became an automated check in `pnpm check`.
Who contributed what: I ran the check myself; the step came from Claude's chat instructions.
What I understand now: The no-key rule has to be enforced by code, not only by my machine's setup, which is why it later became a gate.
Evidence: no-key check in scripts/check.ts (added 2026-12-18).

### Setup checks
- **~11:50 PM — No API key on my machine.** Ran `echo $ANTHROPIC_API_KEY`: empty, so `claude -p` uses my
  Northeastern login, as the brief requires.

## 2026-12-16

Date: 2026-12-16
What I tried and expected: Put the nine-section instructions file where the brief wants it, and write the monorepo scaffold myself instead of having Claude Code generate it, expecting to understand every config file.
What happened: pnpm blocked native builds (better-sqlite3, esbuild), the API showed "Cannot GET /" at the root, and `pnpm --filter @glucotrace/web` matched nothing until I renamed the Vite package.
What I did next: Put the file at docs/AGENTS.md with a one-line CLAUDE.md import, pinned pnpm and allowed native builds, confirmed /api/health returns ok, and renamed the web package. Tests, typecheck and lint then passed.
Who contributed what: I wrote the scaffold by hand in five commits; the instructions file was drafted by Claude in chat and placed and checked by me.
What I understand now: "Cannot GET /" was expected, not a bug, and newer pnpm blocks native build scripts by default, so they must be allowed explicitly.
Evidence: commits at 12:03 AM and at 10:16, 10:19, 10:23, 11:38 and 11:44 PM; docs/AGENTS.md, CLAUDE.md, pnpm-workspace.yaml.

### Instructions file
- **12:00 AM — Instructions file location.** The brief wants the instructions file and card under `docs/` or
  `recipes/`. Put the nine-section file at `docs/AGENTS.md` and made the root `CLAUDE.md` a one-line import
  (`@docs/AGENTS.md`), so Claude Code still loads it automatically. Committed 12:03 AM.

### Scaffold
- **~10:13 PM — Decided to write the scaffold myself** instead of pasting a prompt into Claude Code, so I
  understand every config file. It went in as five commits (10:16, 10:19, 10:23, 11:38 and 11:44 PM):
  workspace root, core + scripts, API, and the web app in two parts.
- **~10:14 PM — Pinned pnpm and allowed native builds.** Set `packageManager: pnpm@10.4.1` in package.json,
  and allowed `better-sqlite3` and `esbuild` to run their build scripts with `onlyBuiltDependencies` in
  pnpm-workspace.yaml, since newer pnpm blocks native builds by default.
- **~10:22 PM — API health check.** Opened localhost:3001 and got "Cannot GET /". Not a bug: the only route
  is `/api/health`, which returned `{"status":"ok"}`.
- **~10:27 PM — Vite setup choices.** Chose ESLint over Oxlint to match my instructions file; said no to
  Vite DevTools and to auto-install, so I could rename the package before installing.
- **~11:37 PM — "No projects matched the filters."** `pnpm --filter @glucotrace/web` failed because I hadn't
  renamed the Vite package yet. Renamed it to `@glucotrace/web`, then the installs worked.
- **~11:44 PM — Result:** `pnpm test`, `pnpm typecheck` and `pnpm lint` pass across all packages.

## 2026-12-17

Date: 2026-12-17
What I tried and expected: Add a run logger so every script run records its command, commit, input hashes, counts and gates.
What happened: The scripts package had no test runner, the first logged run recorded the previous commit because I ran it before committing, and log times came out in UTC, a day ahead of this file's local dates.
What I did next: Added vitest to scripts, broke the logger on purpose to see its test fail, and from then on committed before every logged run. Kept UTC so logs don't depend on the time zone.
Who contributed what: Run logger code from Claude's chat instructions; I ran and checked each step and did the deliberate break.
What I understand now: A log entry is only traceable if the commit it names contains the code that ran, and UTC timestamps mean log dates can differ from local dates.
Evidence: scripts/lib/runlog.ts, runlog.test.ts, first RUN_LOG entry (commit 32ae92d), scripts/smoke.ts.

### Run logging
- **~10:24 PM — Vitest in the scripts package.** The scripts package only had a typecheck script, so there was
  nowhere to run tests for the run logger. Added `vitest` and a `test` script, so `pnpm test` now covers it.
- **~10:31 PM — Run logger.** `scripts/lib/runlog.ts` appends an entry to RUN_LOG.md and writes a report to
  `reports/` for every run: command, commit, duration, sha256 of each input, counts and gates. If any gate
  fails, the whole run is marked failed, so one failed check can't be outvoted. Covered by `runlog.test.ts`.
  Code from Claude's chat instructions; I ran and checked each step.
- **~10:31 PM — Broke it on purpose.** Changed `!g.pass` to `g.pass` in runlog.ts; the "marks the run failed"
  test failed as expected. Reverted, and all 3 tests passed again.
- **10:32 PM — First real RUN_LOG entry.** Added `pnpm smoke`, which checks that the four required files exist
  (docs/AGENTS.md, CLAUDE.md, FRICTIONAL.md, RUN_LOG.md). It passed with 4 of 4 present. Committed 10:33 PM.

### Things I noticed
- **10:32 PM — Log times are UTC.** The run at 10:32 PM on Dec 17 is logged as `2026-12-18T03:32:39Z`, and its
  report file is named for Dec 18. That comes from `toISOString()`, which is always UTC. Keeping it, so logs
  don't depend on the machine's time zone, but the dates won't match this file's local dates.
- **10:32 PM — Entry names the previous commit.** The first entry records commit `32ae92d` because I ran smoke
  before committing `scripts/smoke.ts`, so that commit doesn't contain the script that ran. From now on I
  commit before a logged run, so every entry points at the code that produced it.

## 2026-12-18

Date: 2026-12-18
What I tried and expected: Add the ethics gate, download CGMacros, and ingest about 10 participants with full provenance.
What happened: The gate's first real run caught a tracked .DS_Store, LICENSE.txt downloaded empty, the first ingest errored on 2 participants and the "most readings" rule was really choosing by ID, and a Claude Code review wrongly said a DATA.md line was broken.
What I did next: Untracked the file, used the ?inline link and verified all files against SHA256SUMS.txt, moved grid detection to per day with tests and changed the subset rule, and checked the DATA.md line myself and left it unchanged.
Who contributed what: Ethics gate and ingest code from Claude's chat instructions; I ran and checked each step, did the planted failures and the provenance spot-check, and caught the Claude Code misread.
What I understand now: The CGM grid shifts when a new sensor starts, CGMacros files use 9 different header layouts, and an AI review can misread a file it truncated, so I check claims against the file myself.
Evidence: commit b017960 (pnpm check), ingest commits at 5:51 and 6:04 PM, docs/DATA.md, the SHA256SUMS.txt check.

### Ethics gate
- **~4:17–4:23 PM — Ethics gate.** Added `pnpm check` with three checks: privacy (forbidden files like .env,
  .sqlite and data/raw, files tracked despite .gitignore, and secret patterns), no-key (code under src/ or
  scripts/ must never name the API key variable), and honesty (every number in output/ and reports/ JSON
  needs a `source`). Added `pnpm verify` to run check, tests, typecheck and lint together. Code from Claude's
  chat instructions; I ran and checked each step.
- **~4:23 PM — JSON rule written down.** Added the `source` convention to docs/AGENTS.md, since the honesty
  check enforces it. Committed together with `pnpm check` (b017960).
- **4:24 PM — First real run failed.** `pnpm check` caught a root `.DS_Store` still tracked by git. My
  commit-1 cleanup (`**/.DS_Store`) had only removed the ones inside fall-2026/. Untracked it (committed
  4:25 PM); the gate passed at 4:25 PM.
- **4:26 PM — Planted failures.** Staged a fake key and a key-variable reference, and wrote an output JSON
  with a number but no source. All three gates failed as expected. Removed the files; the gate passed again
  at 4:27 PM. Run logs committed 4:29 PM.

### Dataset
- **~4:40 PM — Downloaded CGMacros 1.0.0** file by file into data/raw/ (gitignored) instead of the bundled
  ZIP, because SHA256SUMS.txt lists the individual files. Skipped the gut-health and microbes dictionaries
  (not used).
- **~4:45 PM — Checksum format.** SHA256SUMS.txt uses one space between hash and filename, which `shasum -c`
  rejects. Checked a copy with fixed spacing; the original file is untouched.
- **~4:46–4:48 PM — LICENSE.txt came back empty.** The plain and `?download` links returned 0 bytes, even
  with `curl -f`. The `?inline` link returned the full 17,406 bytes. All 5 files now match SHA256SUMS.txt
  (zip, PDF dictionary, 2 CSV dictionaries, licence: CC BY-NC-SA 4.0).

### Ingest
- **5:45 PM — First ingest run failed.** 2 participants errored (CGMacros-018, -026: no clear 5-minute grid,
  shares 0.93 and 0.53), and all 10 chosen participants had exactly 2,855 readings, so the "most readings"
  rule was really choosing by ID.
- **~5:46–5:51 PM — Found the cause day by day.** Each day sits on one grid, but the grid shifts between days
  when a new sensor starts (026: minutes 1/6, then 2/7). Moved grid detection to per day, with tests that
  reproduce the bug, committed at 5.51 PM.
- **~5:54 PM — New subset rule.** 2,855 readings is a full ~10-day wear, so many participants tie. Now: at
  least 2,592 readings (90% of a wear), ranked by meals with a carbs value, 3/4/3 across A1c bands.
- **5:54 PM — Re-run passed.** 45 ok, 0 errors, all gates pass. 28,396 real readings kept, 113,583
  interpolated minutes dropped. Code from Claude's chat instructions; I ran and checked each step.
- **~5:55–6:01 PM (estimate) — Provenance spot-check looked wrong.** Database row for CGMacros-004 line 7 had
  111.0, which sat where Libre was in 001's file. The header showed 004 puts Dexcom first; ingest reads
  columns by name, so it was right. Checked all files and found 9 different header layouts.
- **6:01 PM — Untraceable count.** The report counted 1 rejected day but didn't say which. Changed ingest to
  list rejects for participants outside the subset: CGMacros-026, 2021-03-31, 3 rows (the gap between
  sensors). Runs and DATA.md findings committed together at 6.04 PM.
- **~6:07 PM — AI misread a file.** A Claude Code review said the "Rejected day" line in DATA.md was broken.
  Checked lines 89–90 myself, and the sentence was complete. Claude Code said it had cut each line at 160
  characters while reading, which hid the middle of the sentence. Left the line unchanged.

## 2026-12-19

Date: 2026-12-19
What I tried and expected: Build the rest of the loop and its evidence: fixtures, metrics, the explainer through `claude -p`, the verifier, gates 1 and 3 to 5, the honest run, attestation, card, README and the Frictional audit.
What happened: The honesty gate caught my own unsourced output; `claude -p` loaded my repo instructions, `--tools` swallowed the prompt, and a minimal environment without USER could not read my login; the first explanations used vague time wording; and the Frictional audit found my date headings indented and without template fields.
What I did next: Added sources to nested output, ran the model from a temp folder with its own prompt, no tools and PATH, HOME and USER only, tightened the prompt and re-recorded, then fixed the headings and added these labelled blocks.
Who contributed what: Code and doc drafts from Claude's chat instructions; I ran and checked every step, hand-checked 10 meals (Claude checked my working on 5 and caught two errors), and reviewed all 33 sentences myself without AI help.
What I understand now: A verifier can check numbers but not meaning ("the large lunch drove this rise" passes), so my human review is the only check on meaning. I am still unsure why the token count rose to about 70,600 with the lean setup.
Evidence: gate results in output/ and RUN_LOG.md; commits 90aa8f2 (gate 1), c1f212a and 951eaa9 (explainer), 9135a58 (minimal env), 227439d (honest run), e041104 (attestation), 7bd5299 (card and AGENTS.md), 5e68c32 (README).

### Test fixtures
- **~11:20 AM — Why fixtures.** The grader's clean machine has no data/raw/ and no database, so tests need real
  data that lives in the repo. Added a fixture loader in core (builds an in-memory database) and
  `scripts/make-fixtures.ts`, which exports a small slice from the ingest database. Code from Claude's chat
  instructions; I ran and checked each step.
- **11:23 AM — Exported the fixture.** CGMacros-004 (A1c below 5.7%) and CGMacros-005 (A1c 6.5% or above), one
  from each end of the demo subset; each participant's first two days with at least 270 of 288 possible
  readings. 1,152 readings, 19 meals, 211,600 bytes. All three gates passed (two days each, meals present,
  under 1 MB).
- **~11:23 AM — Licence.** CGMacros is CC BY-NC-SA 4.0, which allows sharing a subset with attribution,
  non-commercially, under the same licence. Added data/fixtures/README.md with the source link, the licence,
  what I changed (real readings only, renamed columns with units, provenance kept) and that dates are shifted.
- **11:24 AM — Clean-machine tests pass.** Five tests run on the fixture alone: size under 1 MB, loads into
  SQLite, provenance on every row, one 5-minute grid per participant-day, plausible glucose only. 19 core
  tests pass; `pnpm check` passes.

### Metric definitions
- **11:37 AM — Wrote docs/METRICS.md.** Baseline (median, 30 min before), peak and time to peak (2 h), rise,
  settle time (within 10 mg/dL of baseline, 3 h), and three skip rules (too few baseline readings, another meal
  within 2 h, gap after the meal). Asked Claude to check the choices: added time to peak (promised in the film),
  used 2 h instead of 3 h for the peak and overlap window so fewer meals are skipped, and left out iAUC as too
  hard to explain. Decisions are mine; Claude drafted the wording.
  
### Metrics engine
- **11:38 AM — Metrics engine.** `src/core/metrics.ts` implements docs/METRICS.md exactly: baseline, peak, time
  to peak, rise, settle time and the three skip rules, each rule a named constant. Every computed metric keeps
  the reading ids it came from. Added a `metrics` table. Code from Claude's chat instructions; I ran and checked
  each step.
- **11:39 AM — Tests.** 10 tests: one per rule with hand-workable answers (e.g. the spike case: baseline 100,
  peak 150 at 45 min, rise 50, settles at 95 min), plus one on the real fixture checking every meal gets metrics
  or a known skip reason, and that cited readings exist.
- **11:40 AM — Broke it on purpose.** Changed the minimum baseline readings from 4 to 3; the "fewer than 4
  baseline readings" test failed. Reverted; all tests passed again.
- **11:41 AM — First run.** 494 meals in the demo subset: 266 computed (54%), 228 skipped (219 overlapping
  meal, 3 too few baseline readings, 6 gap after). The "not mostly skipped" gate passed.
- **~11:43 AM — Overlap trade-off.** The 2-hour overlap rule causes almost all skips, since participants often
  log meals close together. Kept it: those meals' responses would mix two meals. Skips are under half, the limit
  I set in METRICS.md, so the rule was not changed. Recorded this in METRICS.md.
- **~11:44 AM — Sanity check.** Looked at 3 computed meals: baselines 97–118.5 mg/dL, peaks 153–209 at 55–84 min,
  all settled within 100–144 min. Time to peak isn't a multiple of 5 because meal times and readings are on
  different clocks (e.g. 11:30 to 12:54 = 84 min), which is correct.

### Gate 1: hand-check
- **~11:53 AM — Export for a blind hand-check.** Added `scripts/export-handcheck.ts`: 10 meals (each demo
  participant's last computed meal), with readings from 30 min before to 3 h after and nearby meals, written
  to eval/handcheck/. Picked the last meal per participant because I had already seen meals 1, 4 and 5 in a
  spot-check. The export leaves out the code's answers.
- **~11:55 AM — Decided to do it myself.** Considered giving the hand-check to Claude Code, but then the answers
  would be AI checking AI-written code, and labeling them "your-input" would be false. Did all 10 by hand.
- **~11:55 AM–1:15 PM — Hand-checked 10 meals** in Excel (not saved) following docs/METRICS.md; answers in
  eval/hand_checks.json, each "source": "your-input". Rule questions I had to settle while working: a tied
  peak uses the earliest minute; minute 0 belongs to neither window; minutes after 120 can't be the peak;
  earlier meals (negative minutes) don't affect settle; an even-count median averages the middle two.
- **Claude's help during the hand-check.** I asked Claude to check my working on 5 meals (61, 411, 453,
  112, 278). It confirmed my values on 4. On meal 112 it caught two errors: I had written the rise as
  13.5 instead of −13.5, and the time to peak as −12 instead of 3. I corrected both before comparing with the
  code. So the other 5 meals were checked without any help.
- **Findings from the hand-check:**
  - Meal 411: glucose still rising at the 2-hour cut-off (true peak 236 at 130 min), so the reported peak
    (218 at 120 min) and rise understate this response.
  - Meal 453: rise of only 7 mg/dL and "settled at 50 min"; glucose was high and falling before the meal. True
    by the rules, misleading in plain language.
  - Meal 112: glucose falling before and after the meal; rise −13.5, flagged as no rise.
  - Meal 278: did not settle, but its lowest value (142) was only 2.5 mg/dL above the target (139.5). With a
    15 mg/dL margin it would count as settled, so settle time depends on a judgment-call threshold.
  - Meal-type labels vary: "snack" here vs "Snacks" in participant 001's file.
- **~1:15 PM — Committed my answers before the comparison,** so they couldn't be adjusted after seeing the code.

### Gate 1: result
- **1:19 PM — 10 of 10 match** (±1 mg/dL, ±5 min, settle status exact). This first run was before the
  comparison test file existed and before the comparison code was committed; I added the test and committed
  afterwards.
- **1:20 PM — Gate 1 now runs in `pnpm test`.** handcheck.test.ts: 11 tests (count check + one per meal).
  All 55 tests pass. Code from Claude's chat instructions; I ran and checked each step.
- **1:21 PM — Honesty gate caught my own output.** `pnpm check` failed: handcheck-results.json had numbers in
  each meal's nested `settle` object without a source. The commit still went through because I ran the
  commands on separate lines, not joined with `&&`. Fixed the script to add a source to nested objects,
  re-ran gate 1 (10 of 10 again) and the check passed at 1:23 PM. Now I chain check and commit with `&&`.

### Explainer
- **~3:10 PM — Explainer rules.** Wrote docs/EXPLAINER.md: 2–3 sentences, every sentence cites the fact
  keys it uses, every number must equal a computed fact with units written out, no causes, advice or
  diagnoses (the data has no meal contents, so no cause can be supported), and edge cases from my
  hand-check (no rise, still rising at the window end, did not settle). Added src/core/explain.ts: the
  facts the model may see, the system prompt, and a parser that checks the reply's shape. Code from
  Claude's chat instructions; I ran and checked each step.
- **~3:14 PM — How the model runs.** `claude -p` with my Northeastern login, no API key (checked that the
  key variable is unset). Run from the repo, it loaded ~3,600 tokens of my build instructions (23,790
  tokens vs 20,187 from /tmp), so the explainer runs from a temp folder with `--system-prompt` (replaces
  Claude Code's default prompt) and `--tools ""` (no file or command access). First try failed: `--tools`
  takes a list and swallowed the prompt; fixed by putting the prompt after `--`. The token count then
  rose to ~70,600. I couldn't tell why and kept the setup, since correctness doesn't depend on it.
- **3:16 PM — claude -p helper.** scripts/lib/claude.ts wraps that call and returns the reply text,
  model name (claude-opus-5-5) and session id. Tested once; the no-key gate passes on it.
- **3:19 PM — First live run, 3 meals.** scripts/explain.ts: `--mode live` records replies with the model
  name and prompt hash to data/fixtures/explanations.json; `--mode replay` reads them with no model call
  and checks they still match today's computed facts and prompt. All 3 parsed and the numbers were
  correct, but times said "after the start of the meal window", which is vague. Committed that run as
  it was, then added "minutes after the meal" to the prompt and re-recorded at 3:21 PM. A replay test
  (runs on a clean machine) rejects recordings made with an older prompt.

### Verifier and gate 3
- **Between 3:21 and 3:34 PM — Verifier.** src/core/verify.ts checks every sentence in code: length,
  citations, every number equals a cited fact (a number matching an uncited fact fails), units, a
  forbidden word list, and the three edge cases. Decision: an extra citation is a warning, not a
  failure, because it states nothing false. Limit: the forbidden list is a word list.
- **3:34 PM — Gate 3: 27 of 27 planted errors caught** (9 kinds × 3 meals: wrong number, missing unit,
  uncited number, cause word, advice, no citation, unknown key, too long, edge case omitted). A cause
  written in other words ("The large lunch drove this rise.") passed all 3 times, as expected: the
  word list can't catch it, which is why gate 4 is a human review.

### Live batch and gate 4
- **3:36 PM — Live batch: 11 fixture meals, 33 sentences, 0 parse errors.** Verifier passes 11 of 11
  with 5 warnings (extra noRise citations). Known verifier gap: citing an empty settleMin (glucose did
  not settle) is not warned.
- **Gate 4 export.** scripts/export-review.ts wrote all 33 sentences with their facts to
  eval/review/review.json, without the verifier's results, and refuses to overwrite it. Added
  scripts/review.ts, a terminal helper that shows one sentence at a time and saves my verdict.
- **~8:36 PM — Gate 4: reviewed all 33 sentences myself,** blind to the verifier, against each
  sentence's facts: 33 accurate, 0 misleading, 0 wrong (0 of 33 verifier-passed sentences flagged).
  Committed my verdicts before running the summary. I did not ask Claude to judge any sentence.

### Gate 5: plausibility
- **8:43 PM — Gate 5: 266 computed meals audited on the full ingest database, 0 flagged.** Bounds (my
  decisions, src/core/plausibility.ts): glucose 40–400 mg/dL, rise at most 250 mg/dL, rise equals peak
  minus baseline, peak inside the window, settle after the peak and inside the window. Code from Claude's
  chat instructions; I ran and checked each step.
- **Observation, not a validated finding:** median baseline rises with A1c band (below 5.7%: 100.5,
  5.7–6.4%: 121.5, 6.5% or above: 128.5 mg/dL; 69, 116 and 81 meals). Median rise is lower below 5.7%
  (33 mg/dL) than in the two higher bands (44 and 44.5), which barely differ. About 10 participants,
  so this is too small a sample to claim anything.

### Break attempt and honest run
- **8:47 PM — Tried to break it four ways.** A wrong number in a recorded sentence: verifier failed that
  meal. A recorded fact changed: replay and 3 tests failed. Database missing: clear message, no crash.
  No raw data or database: all 206 tests still pass. Restored everything; git status showed only logs.
- **8:49 PM — Honest run.** docs/HONEST_RUN.md: the break results, my limits list, and a clean run of
  every command appended straight from the terminal. Code and doc structure from Claude's chat
  instructions; outputs are from my machine.

- **8:55 PM — Attestation.** docs/ATTESTATION.md labels every field as record, script-output,
  local-evidence, external-source, model-inference, your-input or missing, with its source; ethics gate
  output pasted. Table drafted from Claude's chat instructions; I checked it against the code and signed it.

- **~9:03 PM — Minimal env for claude -p.** Comparing AGENTS.md with the code, I found the helper passed my
  whole shell environment, though the hard rules say PATH and HOME only. With only those two, claude -p
  failed silently: no tokens were sent, because macOS needs USER to read the saved login. Tested with
  `env -i`; the helper now passes PATH, HOME and USER, and I updated the hard rule to match.
- **~9:04 PM — Human card and AGENTS.md updated together.** New docs/glucotrace.card.md (purpose, what it
  can and cannot verify, dependencies, annotated commands, failure modes). AGENTS.md had drifted from the
  build (planned script names, output/model_runs/, sentence statuses); updated those lines to match
  what exists, keeping all nine sections. Marked first-run.ts as not built.

- **~9:09 PM — README.** Four parts: what it is, how to run it (only `explain --mode live` needs a model
  and internet), how I validated it (5 gates with results), and why these decisions (verifier first,
  claude -p, recorded replies, SQLite, no causes), plus one worked example and the licences. Drafted
  from Claude's chat instructions; I checked it against my outputs.

- **~9:27 PM — Read-only API.** Five routes over the committed fixture and recordings (no database file
  needed): participants, timeline, meal detail, gates, health. The meal route re-runs the verifier on
  every request, so a stale recording would show as failed. zod on every parameter; a test checks
  that every number in every response carries a source. Code from Claude's chat instructions; I ran
  and checked each step.

- **~9:40 PM — Page redesign.** Rebuilt the web page around checking one meal: what it does and the
  three steps up top, gate results in plain language, meals by day, a meal-window chart that shades
  the baseline and peak windows (windows now come from METRIC_RULES through the API), and sentences
  that highlight the numbers they use. The tests caught a bug: clicking the meal already open left
  the panel stuck on "Loading"; fixed. Design and code from Claude's chat instructions; I ran,
  checked and clicked through it.

- **~10:05 PM — Product polish after looking at the page.** From my screenshots: the font's slashed zero
  made "0 of 33" read as "Ø of 33", so I switched to Source Sans 3; the hand-check gate showed no counts
  (its file has a results list, so the API now counts passes); chart labels collided with the curve;
  verifier notes showed internal names like "noRise". Added a status tag and rise to each meal, and
  skipped meals now explain why and list the meals they overlap. Code from Claude's chat instructions;
  I ran, checked and clicked through it.

- **~11:52–11:57 PM (Dec 19) — First take.** Uncut terminal run; the restore step failed because I pasted
  instruction text into the git checkout command, so gate 3 failed on the still-broken recording
  (eval-planted FAIL at 11:54 PM). Restored the files and committed that take's logs (11:57 PM).

  
## 2026-12-20

Date: 2026-12-20
What I tried and expected: Record the explainer video with an uncut live terminal run, then confirm the project installs from a fresh clone.
What happened: My first take (just before midnight) failed at the restore step, because I pasted instruction text into the git checkout command. The fresh-clone test then showed better-sqlite3 was not building on a clean install: pnpm ignored its build script, and once allowed, node-gyp was missing.
What I did next: Restored the files and re-recorded clean takes, the second showing Claude's live sentences. Added onlyBuiltDependencies to package.json and node-gyp as a dev dependency; a new fresh clone installs and passes all tests.
Who contributed what: I recorded the clips, chose the voice and the lesson line, and ran every check; Claude wrote the narration script, assembled the video with ffmpeg, and diagnosed the install failure with me.
What I understand now: An uncut take means no cuts inside it, not one attempt; and passing tests on my own machine can hide a cached build that a clean machine would not have.
Evidence: run logs from both takes in RUN_LOG.md and reports/; commit "fix: clean-machine install"; the fresh-clone output in this log.

- **~12:00–12:02 AM — Clean take.** One uncut terminal run: check, tests, a live explanation, the verifier,
  a deliberate break that was caught, the restore, and gate 3 (PASS), with the screen only.
- **~12:02–1:13 AM (estimate) — Page walkthrough.** Recorded the page walkthrough and committed the run
  logs (1:13 AM).
- **~1:15–1:45 AM (estimate) — Assembly.** Claude assembled the video in chat with ffmpeg: cropped the
  terminal take to the terminal panel (no cuts inside it), placed the Kokoro (af_bella) narration I
  generated with my brutalist.art toolkit, built the closing card, and cut an outdated "nothing is built
  yet" sentence from my pitch-film intro. I chose the voice, the lesson and the cuts, and watched the result.
- **~1:01–1:04 PM — Second clean take.** Re-recorded the uncut terminal run with one added step,
  `pnpm explain --mode replay | grep -A3 "09:52"`, so the video shows the sentences Claude wrote in the
  live call, with the facts each cites, before the verifier checks them. Maximized the terminal panel
  so the output is readable. Claude re-assembled the video with ffmpeg and a new narration line (B17).
- **~2:10 PM — Fresh-clone test caught an install gap.** All tests passed on a fresh clone, but pnpm
  warned that better-sqlite3 and esbuild build scripts were ignored; my Mac was reusing a cached build.
  pnpm 10.4.1 reads onlyBuiltDependencies from package.json, not pnpm-workspace.yaml, so I added it there.
  A clean reinstall then failed with "node-gyp: command not found": better-sqlite3 compiles itself and
  nothing provided node-gyp. Added node-gyp as a dev dependency. A new fresh clone installs with no
  warnings and all 222 tests pass.

### Clean Linux run and judge baseline (~10:40 PM)

What I tried and expected: Run the course's Frictional audit with `--run` (clean Linux container), expecting a pass because a fresh clone passed on my Mac.
What happened: Install failed on Linux: better-sqlite3 compiles itself and the image has no Python, make or g++ (my Mac has them through Xcode); `pnpm check` also needs `.git`. The LLM-as-judge baseline caught 110 of 110 planted errors (the verifier 99) and rejected 0 of 11 originals.
What I did next: Added the Linux prerequisites to the README and card and a `frictional-run.json`; all 11 container commands then passed. Added data download steps to docs/DATA.md and wrote the judge results, with their limits, into the docs.
Who contributed what: Entry drafted by Claude Code at my request. Claude Code ran the tests, diagnosed the install failure and wrote the judge code and doc edits; I asked for them, approved the live judge calls and ran the commits.
What I understand now: A fresh clone on my Mac is not a clean machine. The judge caught a cause my word list can't, but on one repeated sentence and one run, so it is a candidate second check, not a replacement.
Evidence: RUN_LOG.md (2026-12-21 02:55–03:41 UTC); output/judge-baseline-results.json; frictional-run.json; this branch's PR.

- **~9:55 PM — Clean run on my Mac.** Fresh clone from GitHub: install, 222 tests, check, verify and all five
  gates passed; the rewritten output/*.json files were identical to the committed ones.
- **~10:14 PM — First judge calls.** Ran 2 of 11 judge batches (22 items); every verdict was shown to
  me before any more ran: all 22 correct, including both causes in other words.
- **~10:15 PM — Fresh data download.** Followed the new DATA.md steps from PhysioNet (627 MB); the checksum
  matched, and ingest, metrics and plausibility gave 45 ok, 266 computed, 0 flagged.
- **~10:15–10:25 PM — Linux container.** Frictional `--run` failed at install (better-sqlite3 needs Python,
  make and g++), then at `pnpm check` (no .git). A spec that installs the build tools and runs test,
  typecheck and lint passed all 11 commands.
- **~10:40 PM — Rest of the judge run.** Ran the other 9 batches: 110 of 110 plants caught, 0 of 11
  originals rejected; 10 of the 11 paraphrased-cause verdicts also flagged a fourth sentence.
