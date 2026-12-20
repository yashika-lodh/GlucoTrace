import type { Db } from "./db";
import { factsFor, type ExplainFacts } from "./explain";
import { computeMealMetrics, type MealRef, type Reading } from "./metrics";

export interface ExplainableMeal {
  key: string;
  participant_id: string;
  meal_ts: string;
  facts: ExplainFacts;
}

// Every computed meal in a database, keyed by participant and meal time (stable across rebuilds,
// unlike row ids). Skipped meals are left out: they are never sent to the model.
export function explainableMeals(db: Db): ExplainableMeal[] {
  const out: ExplainableMeal[] = [];
  const pids = (db.prepare("SELECT id FROM participants ORDER BY id").all() as { id: string }[]).map((p) => p.id);
  for (const pid of pids) {
    const readings = db
      .prepare("SELECT id, ts, glucose_mg_dl AS glucose FROM readings WHERE participant_id = ? ORDER BY ts")
      .all(pid) as Reading[];
    const meals = db.prepare("SELECT id, ts FROM meals WHERE participant_id = ? ORDER BY ts").all(pid) as MealRef[];
    for (const meal of meals) {
      const facts = factsFor(computeMealMetrics(meal, meals, readings));
      if (facts) out.push({ key: `${pid} ${meal.ts}`, participant_id: pid, meal_ts: meal.ts, facts });
    }
  }
  return out;
}
