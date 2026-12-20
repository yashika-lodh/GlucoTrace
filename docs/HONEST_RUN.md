# Honest run

Run on 2026-12-19 on my MacBook Air, branch contrib/yashika-l-verified-explanations.
Everything below is pasted terminal output, trimmed only with grep or tail. Nothing was retyped.

## Break attempts

I tried to break the project four ways, restoring the files after each one.

### 1. A wrong number slipped into a recorded explanation
Changed "peak of 153 mg/dL" to "peak of 163 mg/dL" in data/fixtures/explanations.json.
```
FAIL CGMacros-004 2023-09-12T13:29
verify-explanations: failed — 10 of 11 pass, 6 warnings
ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command failed with exit code 1: tsx verify-explanations.ts
```
Caught: the verifier failed that meal and the command exited with an error.

### 2. A recorded fact no longer matches the data
Changed the recorded fact "peak": 153 to 154, as if the data or metrics changed after recording.
```
ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command failed with exit code 1: tsx explain.ts --mode replay
src/core test:  ❯ explanations.test.ts (4 tests | 1 failed)
src/core test:  ❯ planted.test.ts (121 tests | 2 failed)
src/core test:       Tests  3 failed | 188 passed (191)
```
Caught twice: replay failed its facts-unchanged gate, and the tests failed (the drift check, and the
planted test, because the original explanation no longer passes the verifier).

### 3. The database is missing
Moved data/work/glucotrace.sqlite away and ran the plausibility audit.
```
plausibility: failed — data/work/glucotrace.sqlite not found: run pnpm ingest and pnpm metrics first
```
Handled: a clear message and a failed run report, not a crash.

### 4. A clean machine with no raw data and no database
Moved data/raw and data/work away and ran the tests.
```
src/core test:       Tests  191 passed (191)
src/api test:        Tests  1 passed (1)
src/web test:        Tests  1 passed (1)
scripts test:        Tests  13 passed (13)
```
All 206 tests pass on the committed fixtures alone, so a grader's fresh clone can run them.

## Limits

What this project does not catch, or cannot claim:
- **Causes in other words.** The verifier's forbidden list is a word list. "The large lunch drove this
  rise." passes it (gate 3 shows this on purpose). Gate 4, my human review, is the check for meaning.
- **Context.** Each sentence can be true by the rules and still read better than reality, for example
  "settled" after glucose was already high and falling before the meal (hand-check meal 453).
- **Extra citations** are only warnings, and citing an empty settleMin is not warned at all.
- **Window cut-off.** The peak window ends at 120 minutes, so a response still rising then is understated
  (hand-check meal 411). The explanation says it may still have been rising, but the numbers stay cut off.
- **Settle threshold.** "Settled" means within 10 mg/dL of baseline. That is a judgment call: with
  15 mg/dL, hand-check meal 278 would count as settled.
- **Small sample.** The fixture has 2 participants and 11 explained meals; the full audit covers about
  10 participants and 266 meals. The A1c-band medians are observations, not findings.
- **CGM sensor error** is not modeled. Readings are taken as recorded.
- **Model drift.** A new live run can word things differently. Tests replay recorded replies, and replay
  fails if the facts or the prompt change, so stale recordings cannot pass silently.

## Clean run

`pnpm verify`
```
Scope: 4 of 5 workspace projects
src/api typecheck$ tsc --noEmit
src/core typecheck$ tsc --noEmit
src/web typecheck$ tsc -b
src/core typecheck: Done
src/api typecheck: Done
src/web typecheck: Done
scripts typecheck$ tsc --noEmit
scripts typecheck: Done
Scope: 4 of 5 workspace projects
src/web lint$ eslint .
src/web lint: Done
```

`pnpm explain --mode replay`
```
  - Glucose started at a baseline of 160 mg/dL and rose by 20 mg/dL to a peak of 180 mg/dL. [baseline, rise, peak]
  - The peak came 16 minutes after the meal. [timeToPeakMin]
  - Glucose returned near baseline 31 minutes after the meal. [settleStatus, settleMin]
CGMacros-005 2020-08-19T18:19 (claude-opus-5-5)
  - Glucose started at 117 mg/dL and reached a peak of 158 mg/dL, a rise of 41 mg/dL. [baseline, peak, rise, noRise]
  - The peak came 119 minutes after the meal, and glucose may still have been rising when the peak window ended. [timeToPeakMin, peakAtWindowEnd]
  - Glucose did not return near baseline within the window. [settleStatus]
CGMacros-005 2020-08-19T21:35 (claude-opus-5-5)
  - Glucose started at a baseline of 132.5 mg/dL and reached a peak of 190 mg/dL 118 minutes after the meal, a rise of 57.5 mg/dL. [baseline, peak, timeToPeakMin, rise]
  - Glucose may still have been rising when the peak window ended. [peakAtWindowEnd]
  - Glucose did not return near baseline within the window. [settleStatus]
explain replay: ok — 11 recordings; report reports/explain-2026-12-20T01-49-49.260Z.md
```

`pnpm verify-explanations`
```
  warn sentence 2 [extra-citation] cites noRise, which is false
PASS CGMacros-004 2023-09-13T21:14
PASS CGMacros-005 2020-08-18T09:51
  warn sentence 1 [extra-citation] cites noRise, which is false
PASS CGMacros-005 2020-08-18T13:28
PASS CGMacros-005 2020-08-19T09:50
  warn sentence 1 [extra-citation] cites noRise, which is false
PASS CGMacros-005 2020-08-19T13:22
PASS CGMacros-005 2020-08-19T18:19
  warn sentence 1 [extra-citation] cites noRise, which is false
PASS CGMacros-005 2020-08-19T21:35
verify-explanations: ok — 11 of 11 pass, 5 warnings; report reports/verify-explanations-2026-12-20T01-49-49.756Z.md
```

`pnpm eval-planted`
```
missed (known limit) CGMacros-005 2020-08-19T18:19 cause-in-other-words
CAUGHT CGMacros-005 2020-08-19T21:35 wrong-number
CAUGHT CGMacros-005 2020-08-19T21:35 missing-unit
CAUGHT CGMacros-005 2020-08-19T21:35 uncited-number
CAUGHT CGMacros-005 2020-08-19T21:35 cause-word
CAUGHT CGMacros-005 2020-08-19T21:35 advice
CAUGHT CGMacros-005 2020-08-19T21:35 no-citation
CAUGHT CGMacros-005 2020-08-19T21:35 unknown-key
CAUGHT CGMacros-005 2020-08-19T21:35 too-long
CAUGHT CGMacros-005 2020-08-19T21:35 edge-case-omitted
missed (known limit) CGMacros-005 2020-08-19T21:35 cause-in-other-words
eval-planted: ok — 99 of 99 caught; report reports/eval-planted-2026-12-20T01-49-50.292Z.md
```

`pnpm eval-review`
```
eval-review: ok — 33 accurate, 0 misleading, 0 wrong; 0 of 33 verifier-passed sentences flagged by me; report reports/eval-review-2026-12-20T01-49-50.797Z.md
```

`pnpm plausibility`
```
band A1c 5.7–6.4%: 116 meals, median baseline 121.5 mg/dL, median rise 44 mg/dL
band A1c 6.5% or above: 81 meals, median baseline 128.5 mg/dL, median rise 44.5 mg/dL
band A1c below 5.7%: 69 meals, median baseline 100.5 mg/dL, median rise 33 mg/dL
plausibility: ok — 266 audited, 0 flagged; report reports/plausibility-2026-12-20T01-49-51.313Z.md
```

## What the machine could not know
- What was actually eaten beyond the meal log, how much, and when exactly.
- Insulin, medication, stress, illness, sleep or exercise before or after a meal.
- Whether a pattern matters for this person: the explanations describe numbers, not health.
- CGM sensor error and lag (readings trail blood glucose by several minutes).
- Anything about why glucose moved: the model sees only computed numbers, so it is told to give no cause.
