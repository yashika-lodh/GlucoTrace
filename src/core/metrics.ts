// Implements docs/METRICS.md exactly. Change both together.
export const METRIC_RULES = {
  baselineWindowMin: 30,
  minBaselineReadings: 4,
  peakWindowMin: 120,
  minPeakReadings: 20,
  overlapMin: 120,
  settleWindowMin: 180,
  settleMarginMgDl: 10,
} as const;

export const SKIP_REASONS = {
  overlap: "another meal within 2 hours",
  baseline: "fewer than 4 readings in the 30 minutes before the meal",
  gap: "fewer than 20 readings in the 2 hours after the meal",
} as const;
export type SkipKey = keyof typeof SKIP_REASONS;

export const SETTLE_REASONS = {
  nextMeal: "next meal started before glucose settled",
  timeout: "did not return within 3 hours",
} as const;

export interface Reading { id: number; ts: string; glucose: number }
export interface MealRef { id: number; ts: string }

export type Settle =
  | { status: "settled"; minutes: number; readingId: number }
  | { status: "did_not_settle"; reason: string };

export type MealMetrics =
  | { status: "skipped"; skip: SkipKey; reason: string }
  | {
      status: "computed";
      baseline: number; baselineIds: number[];
      peak: number; peakId: number; timeToPeakMin: number;
      rise: number; noRise: boolean;
      settle: Settle;
    };

const toMin = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function computeMealMetrics(meal: MealRef, allMeals: MealRef[], readings: Reading[]): MealMetrics {
  const R = METRIC_RULES;
  const t = toMin(meal.ts);
  const skip = (k: SkipKey): MealMetrics => ({ status: "skipped", skip: k, reason: SKIP_REASONS[k] });

  // Minutes from this meal to every other meal (negative = before).
  const others = allMeals.filter((m) => m.id !== meal.id).map((m) => toMin(m.ts) - t);
  if (others.some((d) => Math.abs(d) <= R.overlapMin)) return skip("overlap");

  const at = readings.map((r) => ({ r, m: toMin(r.ts) - t })).sort((a, b) => a.m - b.m);

  const base = at.filter((x) => x.m >= -R.baselineWindowMin && x.m < 0);
  if (base.length < R.minBaselineReadings) return skip("baseline");

  const after = at.filter((x) => x.m > 0 && x.m <= R.peakWindowMin);
  if (after.length < R.minPeakReadings) return skip("gap");

  const baseline = median(base.map((x) => x.r.glucose));
  let peak = after[0];
  for (const x of after) if (x.r.glucose > peak.r.glucose) peak = x; // earliest wins a tie
  const rise = peak.r.glucose - baseline;

  const later = others.filter((d) => d > 0);
  const nextMeal = later.length ? Math.min(...later) : Infinity;
  const hit = at.find(
    (x) => x.m > peak.m && x.m <= R.settleWindowMin && x.m < nextMeal && x.r.glucose <= baseline + R.settleMarginMgDl,
  );
  const settle: Settle = hit
    ? { status: "settled", minutes: hit.m, readingId: hit.r.id }
    : { status: "did_not_settle", reason: nextMeal <= R.settleWindowMin ? SETTLE_REASONS.nextMeal : SETTLE_REASONS.timeout };

  return {
    status: "computed",
    baseline, baselineIds: base.map((x) => x.r.id),
    peak: peak.r.glucose, peakId: peak.r.id, timeToPeakMin: peak.m,
    rise, noRise: rise <= 0,
    settle,
  };
}
