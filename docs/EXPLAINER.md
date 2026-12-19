# Explainer rules

The explainer turns one meal's computed metrics into a short plain-language explanation.
Code computes the numbers, Claude explains them, and code checks every sentence (the verifier).
These are my decisions; the verifier enforces them.

## What the model sees
Only the computed facts for one meal: baseline, peak, timeToPeakMin, rise, noRise,
settleStatus, settleMin, peakAtWindowEnd. Nothing else: no meal contents, no participant details.
Skipped meals are never sent to the model; the app shows the code's skip reason instead.

## Rules
1. Length: 2 or 3 sentences.
2. Citations: each sentence lists the fact keys it uses. A sentence with no citation fails.
3. Numbers: every number must equal a fact value exactly (baseline and rise may end in .5;
   minutes are whole). Units are written out: mg/dL, minutes.
4. Forbidden: medical advice, diagnoses, and any cause for the change (food, carbs,
   exercise, health). The data has no meal contents, so no cause can be supported.
5. Edge cases from my hand-check:
   - noRise true: the explanation must say there was no rise.
   - peakAtWindowEnd true (peak in the last 5 minutes of the peak window, like meal 411):
     must say glucose may still have been rising.
   - did_not_settle: must say glucose did not return near baseline within the window.

## How it runs
`claude -p` with my Northeastern login (no API key), from a temp folder, with
`--system-prompt` (replaces Claude Code's default prompt and the repo instructions) and
`--tools ""` (the model cannot read files or run commands). Responses are recorded with the
model name and replayed in tests, so tests never call the model.

## Verifier (src/core/verify.ts)
Checks every sentence in code: length, citations, every number equals a cited fact, units,
forbidden words, and the three edge cases. A number matching a fact the sentence does not cite fails.
Decision: an extra citation (citing a fact the sentence does not state, or a false flag) is a
warning, not a failure, because it states nothing false. Seen in the first live run (meal
CGMacros-004 2023-09-12T09:52 cites noRise and peakAtWindowEnd without stating them).
Limit: the forbidden list is a word list, so a cause phrased in other words can slip through.
That is why gate 4 is a human review.

## Gate 3: planted errors (src/core/planted.ts)
Each recorded explanation is broken in nine known ways (wrong number, missing unit, uncited number,
cause word, advice, no citation, unknown key, too long, edge case omitted). The verifier must catch
every one. A tenth plant, a cause in other words ("The large lunch drove this rise."), is expected to
pass: it shows the word-list limit and why gate 4 is a human review.
