import { existsSync } from "node:fs";
import path from "node:path";
import { computeMealMetrics, openDb, type MealRef, type Reading } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const DB_FILE = "data/work/glucotrace.sqlite";
const abs = (p: string) => path.join(ROOT, p);
const run = startRun("compute-metrics", { inputs: [DB_FILE] });

try {
  if (!existsSync(abs(DB_FILE))) throw new Error(`${DB_FILE} not found: run pnpm ingest first`);
  const db = openDb(abs(DB_FILE));
  db.exec("DELETE FROM metrics");

  const insert = db.prepare(`INSERT INTO metrics (meal_id, status, skip_reason, baseline_mg_dl, peak_mg_dl, time_to_peak_min,
    rise_mg_dl, no_rise, settle_status, settle_min, settle_reason, baseline_reading_ids, peak_reading_id, settle_reading_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  const counts = { meals: 0, computed: 0, skipped_overlap: 0, skipped_baseline: 0, skipped_gap: 0, settled: 0, did_not_settle: 0, no_rise: 0 };
  const participants = (db.prepare("SELECT id FROM participants ORDER BY id").all() as { id: string }[]).map((p) => p.id);

  db.transaction(() => {
    for (const pid of participants) {
      const readings = db.prepare("SELECT id, ts, glucose_mg_dl AS glucose FROM readings WHERE participant_id = ? ORDER BY ts").all(pid) as Reading[];
      const meals = db.prepare("SELECT id, ts FROM meals WHERE participant_id = ? ORDER BY ts").all(pid) as MealRef[];
      for (const meal of meals) {
        counts.meals++;
        const r = computeMealMetrics(meal, meals, readings);
        if (r.status === "skipped") {
          counts[`skipped_${r.skip}`]++;
          insert.run(meal.id, "skipped", r.reason, null, null, null, null, null, null, null, null, null, null, null);
          continue;
        }
        counts.computed++;
        if (r.noRise) counts.no_rise++;
        if (r.settle.status === "settled") counts.settled++;
        else counts.did_not_settle++;
        insert.run(
          meal.id, "computed", null, r.baseline, r.peak, r.timeToPeakMin, r.rise, r.noRise ? 1 : 0,
          r.settle.status,
          r.settle.status === "settled" ? r.settle.minutes : null,
          r.settle.status === "did_not_settle" ? r.settle.reason : null,
          JSON.stringify(r.baselineIds), r.peakId,
          r.settle.status === "settled" ? r.settle.readingId : null,
        );
      }
    }
  })();

  const stored = (db.prepare("SELECT COUNT(*) AS n FROM metrics").get() as { n: number }).n;
  db.close();
  const skipped = counts.meals - counts.computed;

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { ...counts, skipped },
    gates: [
      { name: "every-meal-has-metrics-or-reason", pass: stored === counts.meals, detail: `${stored} of ${counts.meals}` },
      { name: "not-mostly-skipped", pass: skipped <= counts.meals / 2,
        detail: `${skipped} of ${counts.meals} skipped (METRICS.md: revisit the rule if most are skipped)` },
    ],
    outputs: [`${DB_FILE} (metrics table)`],
  });
  console.log(`compute-metrics: ${status} — ${counts.computed} computed, ${skipped} skipped `
    + `(overlap ${counts.skipped_overlap}, baseline ${counts.skipped_baseline}, gap ${counts.skipped_gap}); report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`compute-metrics: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
