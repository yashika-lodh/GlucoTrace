import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { openDb } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const DB_FILE = "data/work/glucotrace.sqlite";
const OUT = "data/fixtures/cgmacros-fixture.json";
// Decision: one participant from the lowest and one from the highest A1c band in the demo subset.
const PARTICIPANTS = ["CGMacros-004", "CGMacros-005"];
const MIN_READINGS_PER_DAY = 270; // a full day has 288 five-minute readings
const MAX_BYTES = 1_000_000;

const abs = (p: string) => path.join(ROOT, p);
const run = startRun("make-fixtures", { inputs: [DB_FILE] });

try {
  if (!existsSync(abs(DB_FILE))) throw new Error(`${DB_FILE} not found: run pnpm ingest first`);
  const db = openDb(abs(DB_FILE));

  const participants: unknown[] = [];
  const readings: unknown[] = [];
  const meals: unknown[] = [];
  const daysFound: Record<string, number> = {};
  const mealsFound: Record<string, number> = {};

  for (const id of PARTICIPANTS) {
    const days = (db.prepare(
      "SELECT substr(ts, 1, 10) AS day FROM readings WHERE participant_id = ? GROUP BY day HAVING COUNT(*) >= ? ORDER BY day LIMIT 2",
    ).all(id, MIN_READINGS_PER_DAY) as { day: string }[]).map((d) => d.day);
    daysFound[id] = days.length;

    participants.push(...db.prepare("SELECT id, a1c_pct, a1c_band, source_file, source_line FROM participants WHERE id = ?").all(id));
    const inDays = `substr(ts, 1, 10) IN (${days.map(() => "?").join(", ") || "''"})`;
    readings.push(...db.prepare(
      `SELECT participant_id, ts, glucose_mg_dl, device, source_file, source_line FROM readings WHERE participant_id = ? AND ${inDays} ORDER BY ts`,
    ).all(id, ...days));
    const m = db.prepare(
      `SELECT participant_id, ts, meal_type, calories_kcal, carbs_g, protein_g, fat_g, fiber_g, amount_consumed_pct, source_file, source_line FROM meals WHERE participant_id = ? AND ${inDays} ORDER BY ts`,
    ).all(id, ...days);
    mealsFound[id] = m.length;
    meals.push(...m);
  }
  db.close();

  mkdirSync(abs("data/fixtures"), { recursive: true });
  writeFileSync(abs(OUT), JSON.stringify({
    description: "Test fixture: 2 CGMacros participants x 2 days, real Dexcom readings only, exported from the ingest database by scripts/make-fixtures.ts.",
    licence: "CC BY-NC-SA 4.0 (same as CGMacros). Non-commercial use only. See data/fixtures/README.md.",
    source: "CGMacros 1.0.0, PhysioNet: https://physionet.org/content/cgmacros/1.0.0/",
    participants, readings, meals,
  }) + "\n");
  const bytes = statSync(abs(OUT)).size;

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { participants: participants.length, readings: readings.length, meals: meals.length, bytes },
    gates: [
      { name: "two-days-per-participant", pass: PARTICIPANTS.every((id) => daysFound[id] === 2),
        detail: PARTICIPANTS.map((id) => `${id}: ${daysFound[id]} days`).join(", ") },
      { name: "meals-present", pass: PARTICIPANTS.every((id) => mealsFound[id] > 0),
        detail: PARTICIPANTS.map((id) => `${id}: ${mealsFound[id]} meals`).join(", ") },
      { name: "under-1-mb", pass: bytes < MAX_BYTES, detail: `${bytes} bytes` },
    ],
    outputs: [OUT],
  });
  console.log(`make-fixtures: ${status} — ${readings.length} readings, ${meals.length} meals, ${bytes} bytes (report ${reportPath})`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`make-fixtures: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
