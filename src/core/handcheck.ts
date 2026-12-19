import { computeMealMetrics, type MealMetrics, type MealRef, type Reading } from "./metrics";

export interface HandCheck {
  meal_id: number;
  baseline_mg_dl: number | null; peak_mg_dl: number | null; time_to_peak_min: number | null;
  rise_mg_dl: number | null; settle_status: string | null; settle_min: number | null;
  source: string;
}
export interface HandCheckMeal { meal_id: number; ts: string; other_meals_within_3h: { ts: string }[] }

// Tolerances from docs/METRICS.md (Checks).
export const HANDCHECK_TOLERANCE = { mgDl: 1, minutes: 5 } as const;

// CSV columns: reading_id, ts, minutes_from_meal, glucose_mg_dl, source_file, source_line
export function parseHandcheckCsv(text: string): Reading[] {
  return text.trim().split("\n").slice(1).map((line) => {
    const [id, ts, , glucose] = line.split(",");
    return { id: Number(id), ts, glucose: Number(glucose) };
  });
}

export function compareHandCheck(hand: HandCheck, meal: HandCheckMeal, readings: Reading[]) {
  const ref: MealRef = { id: meal.meal_id, ts: meal.ts };
  const others: MealRef[] = meal.other_meals_within_3h.map((o, i) => ({ id: -(i + 1), ts: o.ts }));
  const code: MealMetrics = computeMealMetrics(ref, [ref, ...others], readings);
  const diffs: string[] = [];
  if (code.status !== "computed") {
    diffs.push(`code skipped the meal: ${code.reason}`);
    return { pass: false, code, diffs };
  }
  const near = (name: string, h: number | null, c: number, tol: number) => {
    if (h === null || Math.abs(h - c) > tol) diffs.push(`${name}: hand ${h}, code ${c}`);
  };
  near("baseline_mg_dl", hand.baseline_mg_dl, code.baseline, HANDCHECK_TOLERANCE.mgDl);
  near("peak_mg_dl", hand.peak_mg_dl, code.peak, HANDCHECK_TOLERANCE.mgDl);
  near("time_to_peak_min", hand.time_to_peak_min, code.timeToPeakMin, HANDCHECK_TOLERANCE.minutes);
  near("rise_mg_dl", hand.rise_mg_dl, code.rise, HANDCHECK_TOLERANCE.mgDl);
  if (hand.settle_status !== code.settle.status) {
    diffs.push(`settle_status: hand ${hand.settle_status}, code ${code.settle.status}`);
  } else if (code.settle.status === "settled") {
    near("settle_min", hand.settle_min, code.settle.minutes, HANDCHECK_TOLERANCE.minutes);
  } else if (hand.settle_min !== null) {
    diffs.push(`settle_min: hand ${hand.settle_min}, should be null when did_not_settle`);
  }
  return { pass: diffs.length === 0, code, diffs };
}
