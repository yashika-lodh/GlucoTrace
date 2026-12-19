# Meal metrics — definitions

Decisions by Yashika, 2026-12-19. These are definitions, not medical thresholds: they describe what the
sensor recorded around a meal and say nothing about health. Implemented in `src/core/metrics.ts` (commit 11).

## Inputs
- **Readings:** real Dexcom readings only (5-minute grid, see docs/DATA.md). Interpolated minutes are never used.
- **Meal time:** the timestamp of the meal row. All meal types count, including Snacks.
- **Units:** glucose in mg/dL, time in minutes after the meal.

## Metrics
| Metric | Definition | Unit |
|---|---|---|
| Baseline | Median of real readings from 30 min before the meal up to (not including) the meal time | mg/dL |
| Peak | Highest real reading in the 2 hours after the meal (earliest one if tied) | mg/dL |
| Time to peak | Minutes from the meal to the peak reading | min |
| Rise | Peak minus baseline. Can be zero or negative; then flagged "no rise above baseline" | mg/dL |
| Settle time | Minutes from the meal to the first real reading after the peak that is at or below baseline + 10 mg/dL, within 3 hours of the meal. Otherwise "did not settle" with the reason (no return within 3 hours, or the next meal started first) | min |

Every metric records the reading ids it came from (the baseline readings, the peak reading, the settle reading),
so any number can be traced to its database rows and, through them, to the CGMacros file and line.

## Skip rules (a skipped meal gets no metrics, only a reason)
1. **Too few baseline readings:** fewer than 4 real readings in the 30 minutes before the meal (6 are possible).
2. **Overlapping meal:** another meal within 2 hours before or after. The response would mix two meals, and the
   baseline would already be raised by the earlier one.
3. **Gap after the meal:** fewer than 20 real readings in the 2 hours after the meal (24 are possible).

## Why these choices
- **30-minute baseline:** 6 Dexcom readings, and a median ignores one odd value. 15 minutes (3 readings) is
  easier to throw off; 60 minutes is more likely to overlap an earlier snack.
- **2-hour peak and overlap window:** most meal peaks come within 2 hours. A 3-hour overlap rule would skip
  many more meals, since participants log three meals plus snacks a day.
- **3-hour settle window:** returning to baseline can take longer than the peak; reported as "did not settle"
  rather than guessed when it doesn't happen in time.
- **10 mg/dL settle margin:** a simple, explainable "back near where it started".
- **Skipping instead of estimating:** a skipped meal with a reason is better than a number that mixes meals or
  rests on too few readings.
- **Left out on purpose:** incremental area under the curve (iAUC), common in research but hard to explain to
  non-experts; glycemic index; any health judgment or comparison to clinical targets.

## Checks
- 10 meals hand-checked against these definitions (gate 1, commit 12): tolerance ±1 mg/dL and ±5 min.
- Skip counts and reasons are logged on every run of `scripts/compute-metrics.ts`. If the skip rules remove most
  meals, the rule is revisited and the change logged, not quietly loosened.

## First run (2026-12-19, scripts/compute-metrics.ts, demo subset)
- 494 meals: 266 computed (54%), 228 skipped: 219 overlapping meal, 3 too few baseline readings, 6 gap after.
- The overlap rule removes most of the skipped meals. Kept as a trade-off: those meals' responses would mix
  two meals. Skips stay under half, the limit set above, so the rule was not changed.
