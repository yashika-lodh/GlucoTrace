import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { openDb } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const DB_FILE = "data/work/glucotrace.sqlite";
const OUT_DIR = "eval/handcheck";
const HAND_FILE = "eval/hand_checks.json";
const BEFORE = 30;
const AFTER = 180;

const abs = (p: string) => path.join(ROOT, p);
const toMin = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;
const run = startRun("export-handcheck", { inputs: [DB_FILE] });

try {
  if (!existsSync(abs(DB_FILE))) throw new Error(`${DB_FILE} not found: run pnpm ingest and pnpm metrics first`);
  const db = openDb(abs(DB_FILE));
  mkdirSync(abs(OUT_DIR), { recursive: true });

  // Decision: each participant's LAST computed meal, so none of the meals already seen (1, 4, 5) are used.
  const participants = (db.prepare("SELECT id FROM participants ORDER BY id").all() as { id: string }[]).map((p) => p.id);
  const picks: { meal_id: number; participant_id: string; ts: string; meal_type: string }[] = [];
  for (const pid of participants) {
    const row = db.prepare(
      `SELECT meals.id AS meal_id, meals.participant_id, meals.ts, meals.meal_type FROM meals
       JOIN metrics ON metrics.meal_id = meals.id
       WHERE metrics.status = 'computed' AND meals.participant_id = ? ORDER BY meals.ts DESC LIMIT 1`,
    ).get(pid) as (typeof picks)[number] | undefined;
    if (row) picks.push(row);
  }

  const mealsInfo: unknown[] = [];
  let readingsExported = 0;
  for (const p of picks) {
    const t = toMin(p.ts);
    const readings = (db.prepare(
      "SELECT id, ts, glucose_mg_dl, source_file, source_line FROM readings WHERE participant_id = ? ORDER BY ts",
    ).all(p.participant_id) as { id: number; ts: string; glucose_mg_dl: number; source_file: string; source_line: number }[])
      .map((r) => ({ ...r, minutes: toMin(r.ts) - t }))
      .filter((r) => r.minutes >= -BEFORE && r.minutes <= AFTER);
    readingsExported += readings.length;

    const lines = ["reading_id,ts,minutes_from_meal,glucose_mg_dl,source_file,source_line"];
    for (const r of readings) lines.push([r.id, r.ts, r.minutes, r.glucose_mg_dl, r.source_file, r.source_line].join(","));
    writeFileSync(abs(`${OUT_DIR}/meal-${p.meal_id}.csv`), lines.join("\n") + "\n");

    const others = (db.prepare("SELECT ts FROM meals WHERE participant_id = ? AND id != ? ORDER BY ts").all(p.participant_id, p.meal_id) as { ts: string }[])
      .map((o) => ({ ts: o.ts, minutes_from_meal: toMin(o.ts) - t, source: "meals table (ingest)" }))
      .filter((o) => Math.abs(o.minutes_from_meal) <= AFTER);
    mealsInfo.push({ ...p, readings_file: `${OUT_DIR}/meal-${p.meal_id}.csv`, other_meals_within_3h: others });
  }
  writeFileSync(abs(`${OUT_DIR}/meals.json`), JSON.stringify(mealsInfo, null, 2) + "\n");

  // A blank answer sheet for the hand-check. Never overwritten once it exists.
  if (!existsSync(abs(HAND_FILE))) {
    writeFileSync(abs(HAND_FILE), JSON.stringify(picks.map((p) => ({
      meal_id: p.meal_id, baseline_mg_dl: null, peak_mg_dl: null, time_to_peak_min: null,
      rise_mg_dl: null, settle_status: null, settle_min: null, source: "your-input",
    })), null, 2) + "\n");
  }
  db.close();

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { meals_exported: picks.length, readings_exported: readingsExported },
    gates: [{ name: "ten-meals", pass: picks.length === 10, detail: `${picks.length} meals` }],
    outputs: [OUT_DIR, HAND_FILE],
    notes: [`meals: ${picks.map((p) => p.meal_id).join(", ")}`],
  });
  console.log(`export-handcheck: ${status} — ${picks.length} meals: ${picks.map((p) => p.meal_id).join(", ")} (report ${reportPath})`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`export-handcheck: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
