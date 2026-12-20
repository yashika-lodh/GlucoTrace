# GlucoTrace: meal-by-meal glucose explanations you can check

**Yashika Lodh** · INFO7375 capstone, Northeastern University, December 2026
Repo: https://github.com/yashika-lodh/GlucoTrace · Live case study: https://www.yashikalodh.com/projects/glucotrace

![GlucoTrace showing one meal: the glucose curve with the baseline and peak windows shaded, the computed numbers, and Claude's explanation marked "Verified by code"](glucotrace-ui.png)

## The problem

Someone who has just started wearing a continuous glucose monitor sees their glucose jump after
breakfast and wants to know what happened. An AI model can describe the curve in friendly language,
but it can also get a number wrong, or say something that sounds like a cause or a diagnosis. That's
worse than no explanation at all, because it reads as confident.

So the question I built this around was: **why should anyone believe the explanation?**

## What I built

GlucoTrace takes CGM readings and logged meals from the public CGMacros dataset, computes how glucose
responded to each meal, has Claude explain each response in plain language, and then checks every
sentence in code before it is shown as fact.

```mermaid
flowchart LR
  A["CGMacros CSVs (PhysioNet)"] -->|ingest, keeps file and row| B[("SQLite")]
  B -->|metrics.ts| C["Meal facts: baseline, peak, rise, settle"]
  C -->|facts only| D["claude -p: temp folder, own prompt, no tools"]
  D -->|recorded reply| E["Sentences + the facts each cites"]
  C --> F{"verify.ts"}
  E --> F
  F -->|pass| G["Shown as verified"]
  F -->|fail| H["Shown as failed, never as fact"]
```

- **Code computes.** For each meal: the baseline (median of the 30 minutes before), the peak in the
  next 2 hours, the rise, and when glucose came back near baseline. Every reading keeps its source file
  and row, so any number traces back to the dataset.
- **Claude explains.** The model sees only one meal's computed numbers, nothing else. It must write 2–3
  sentences, list the facts each sentence uses, and give no cause, advice or diagnosis.
- **Code checks.** A deterministic verifier checks that every number equals a fact the sentence cites,
  with the right unit, that no forbidden cause or advice words appear, and that edge cases ("no rise",
  "may still have been rising") are stated when they apply.
- **The web page** shows the meal's glucose curve with the rules drawn on it, the numbers, and the
  explanation. Hovering over a sentence highlights the numbers it uses, so a reader can check it.

Stack: TypeScript, React, Recharts, Express, SQLite, Vitest; Claude through Claude Code's headless mode
with my own login, so there is no API key anywhere in the project.

## How I know it works

Five gates, each with a command anyone can re-run from a fresh clone:

| Gate | What it checks | Result |
|---|---|---|
| 1. Hand-check | I computed 10 meals by hand; the code must match | 10 of 10 match |
| 2. Verifier | every recorded sentence checked in code | 11 of 11 explanations pass (33 sentences) |
| 3. Planted errors | 9 kinds of known errors planted in every explanation | 99 of 99 caught |
| 4. Human review | I read every sentence against its numbers, blind to the verifier | 0 of 33 flagged |
| 5. Plausibility | every computed meal in the full dataset subset | 266 audited, 0 flagged |

**The one honest metric:** the verifier caught **99 of 99** planted errors, and missed **11 of 11** on
purpose. Those 11 were a cause written in other words ("The large lunch drove this rise."), which a word
list can't catch. I kept that plant in the test suite so the limit stays visible: the code checks
numbers, and only a human checks meaning.

## What's verified and what's inferred

Every field in the project is labelled in `docs/ATTESTATION.md`: readings and meals are records from the
dataset; metrics and gate results are script output; the explanation text is model inference until the
verifier passes it; the metric rules and my review verdicts are my own input. What isn't in the data at
all (insulin, medication, stress, what was actually eaten beyond the log) is listed as missing, and the
model is told never to guess at it.

## Where it fails

- **The limitation it can't verify:** whether a correct sentence still misleads. "Glucose settled 10
  minutes after the meal" can be true by the rules while glucose was already high and falling before
  the meal. Only a human review catches that, and mine is one reviewer.
- Causes phrased outside the word list pass the verifier.
- The peak window ends at 2 hours, so a response still rising then is understated (the explanation says
  so, but the numbers stay cut off).
- "Back near baseline" depends on a 10 mg/dL margin I chose.
- CGM readings lag blood glucose and have sensor error, which isn't modeled.
- A small sample: 2 participants in the demo, about 10 in the full audit.

## Decisions I'd defend

- **A code verifier, not an AI judge.** An AI checking AI can share the same mistake. A deterministic
  verifier gives the same answer every time and can be tested with planted errors.
- **Refusing to explain what it can't measure.** Meals logged within 2 hours of each other have
  overlapping glucose responses, so they're skipped with a reason and never sent to the model.
- **Recorded replies, replayed in tests.** Tests run with no model and no internet, and replay fails if
  the facts or the prompt change, so a stale explanation can't pass silently.
- **SQLite over a hosted database.** The grader's clean machine has no credentials; everything runs from
  the repo.

## What went wrong along the way

- My own ethics gate caught an output file I wrote with numbers but no source.
- The first live explanations had correct numbers but said "after the start of the meal window", which a
  reader couldn't place. I tightened the prompt and re-recorded.
- Running the model with only PATH and HOME failed silently: macOS also needs USER to reach the saved
  login. I found it by testing each variable with `env -i`.
- Looking at the rendered page, the interface font's slashed zero made "0 of 33" read as "Ø of 33". I
  switched fonts.

## My role and AI's role

I made the product and metric decisions, wrote the monorepo scaffold by hand, computed the gate 1 meals
myself (Claude checked my working on 5 of them and caught two errors, which I corrected), reviewed all 33
sentences myself without AI help, and ran and checked every step. Most of the code and docs were written
from Claude's step-by-step instructions in chat. The dated build log, `FRICTIONAL.md`, records where.

## What I'd do next

A second human reviewer for gate 4, an axe accessibility audit, a larger and more varied sample, and
testing the explanations with people who actually wear a CGM.

---

Data: CGMacros (PhysioNet), CC BY-NC-SA 4.0. Code: MIT. Not medical advice.
