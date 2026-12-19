import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { a1cBand, checkGlucose, openDb, parseTimestamp, realReadingsByDay, type Point } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const RAW_DIR = "data/raw/CGMacros";
const ZIP = "data/raw/CGMacros_dateshifted365.zip";
const BIO = `${RAW_DIR}/bio.csv`;
const DB_FILE = "data/work/glucotrace.sqlite";
const SUBSET_FILE = "output/ingest-subset.json";
const PER_BAND: Record<string, number> = { "A1c below 5.7%": 3, "A1c 5.7–6.4%": 4, "A1c 6.5% or above": 3 };
const GRID_MIN_SHARE = 0.95;
// Decision: near-complete glucose coverage = at least 90% of a 10-day Dexcom wear (2,880 five-minute readings).
const MIN_READINGS = 2592;

const abs = (p: string) => path.join(ROOT, p);
const run = startRun("ingest", { inputs: [ZIP, BIO] });

interface Reject { file: string; line: number | null; field: string | null; value: string | null; reason: string }
interface Meal {
  line: number; ts: string; type: string;
  calories: number | null; carbs: number | null; protein: number | null;
  fat: number | null; fiber: number | null; amount: number | null;
}
interface Summary {
  id: string; file: string; status: "ok" | "empty" | "error"; reason?: string;
  a1c: number | null; band: string | null;
  real: Point[]; interpolated: number; daysRejected: number; meals: Meal[]; rejects: Reject[];
}

const mealsWithCarbs = (s: Summary) => s.meals.filter((m) => m.carbs !== null).length;

// rows[i] is line i + 2 of the file (line 1 is the header). Assumes no field spans two lines.
function readCsv(rel: string) {
  const records = parse(readFileSync(abs(rel), "utf8"), { relax_column_count: true }) as string[][];
  const [header, ...rows] = records;
  return { header: header.map((h) => h.trim()), rows };
}

const num = (s: string | undefined) => {
  if (s === undefined || s.trim() === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

function ingestParticipant(id: string, bioById: Map<string, { a1c: number | null; line: number }>): Summary {
  const file = `${RAW_DIR}/${id}/${id}.csv`;
  const a1c = bioById.get(id)?.a1c ?? null;
  const base: Omit<Summary, "status" | "reason"> = {
    id, file, a1c, band: a1c === null ? null : a1cBand(a1c),
    real: [], interpolated: 0, daysRejected: 0, meals: [], rejects: [],
  };

  let csv: ReturnType<typeof readCsv>;
  try {
    csv = readCsv(file);
  } catch (e) {
    return { ...base, status: "error", reason: `unreadable: ${(e as Error).message}` };
  }

  const col = (name: string) => csv.header.indexOf(name);
  const c = {
    ts: col("Timestamp"), dexcom: col("Dexcom GL"), meal: col("Meal Type"),
    calories: col("Calories"), carbs: col("Carbs"), protein: col("Protein"),
    fat: col("Fat"), fiber: col("Fiber"), amount: col("Amount Consumed"),
  };
  if (c.ts < 0 || c.dexcom < 0 || c.meal < 0) {
    return { ...base, status: "error", reason: "expected columns missing" };
  }

  const points: Point[] = [];
  const meals: Meal[] = [];
  const rejects: Reject[] = [];
  let previous = "";

  csv.rows.forEach((r, i) => {
    const line = i + 2;
    const ts = parseTimestamp(r[c.ts] ?? "");
    if (!ts) {
      rejects.push({ file, line, field: "Timestamp", value: r[c.ts] ?? null, reason: "unrecognised timestamp format" });
      return;
    }
    if (ts <= previous) {
      rejects.push({ file, line, field: "Timestamp", value: r[c.ts], reason: "timestamp not after previous row" });
      return;
    }
    previous = ts;

    const raw = (r[c.dexcom] ?? "").trim();
    if (raw !== "") {
      const value = Number(raw);
      if (Number.isFinite(value)) points.push({ line, ts, value });
      else rejects.push({ file, line, field: "Dexcom GL", value: raw, reason: "not a number" });
    }

    const type = (r[c.meal] ?? "").trim();
    if (type) {
      meals.push({
        line, ts, type,
        calories: num(r[c.calories]), carbs: num(r[c.carbs]), protein: num(r[c.protein]),
        fat: num(r[c.fat]), fiber: num(r[c.fiber]), amount: num(r[c.amount]),
      });
    }
  });

  if (points.length === 0) return { ...base, status: "empty", reason: "no Dexcom values", meals, rejects };

  // Grid detected per day: a new sensor shifts the 5-minute clock (seen in CGMacros-018 and -026).
  const byDay = realReadingsByDay(points, 5, GRID_MIN_SHARE);
  for (const d of byDay.rejectedDays) {
    rejects.push({
      file, line: d.firstLine, field: "Dexcom GL", value: d.day,
      reason: `day ${d.day}: no clear 5-minute grid (share ${d.share.toFixed(2)}); ${d.rows} rows not used`,
    });
  }
  const real: Point[] = [];
  for (const p of byDay.real) {
    const why = checkGlucose(p.value);
    if (why) rejects.push({ file, line: p.line, field: "Dexcom GL", value: String(p.value), reason: why });
    else real.push(p);
  }
  if (real.length === 0) {
    return { ...base, status: "error", reason: "no day with a clear 5-minute Dexcom grid", meals, rejects };
  }
  return {
    ...base, status: "ok", real, interpolated: byDay.interpolated,
    daysRejected: byDay.rejectedDays.length, meals, rejects,
  };
}

try {
  // 1. The zip must match PhysioNet's published checksum.
  const published = readFileSync(abs("data/raw/SHA256SUMS.txt"), "utf8")
    .split("\n").map((l) => l.trim().split(/\s+/))
    .find(([, name]) => name === "CGMacros_dateshifted365.zip")?.[0];
  const zipHash = run.inputs[0].sha256;

  // 2. A1c per participant from bio.csv.
  const bio = readCsv(BIO);
  const subjectCol = bio.header.indexOf("subject");
  const a1cCol = bio.header.indexOf("A1c PDL (Lab)");
  if (subjectCol < 0 || a1cCol < 0) throw new Error("bio.csv: 'subject' or 'A1c PDL (Lab)' column not found");
  const bioById = new Map<string, { a1c: number | null; line: number }>();
  bio.rows.forEach((r, i) => {
    const n = Number(r[subjectCol]);
    const id = Number.isInteger(n) ? `CGMacros-${String(n).padStart(3, "0")}` : r[subjectCol].trim();
    bioById.set(id, { a1c: num(r[a1cCol]), line: i + 2 });
  });

  // 3. Every participant folder.
  const folders = readdirSync(abs(RAW_DIR)).filter((n) => /^CGMacros-\d{3}$/.test(n)).sort();
  const all = folders.map((id) => ingestParticipant(id, bioById));
  const ok = all.filter((s) => s.status === "ok");
  const empty = all.filter((s) => s.status === "empty");
  const errors = all.filter((s) => s.status === "error");
  const noBio = all.filter((s) => s.a1c === null);

  // 4. Subset: near-complete coverage, then the most meals with a carbs value, in each A1c band.
  const selected: Summary[] = [];
  for (const [band, n] of Object.entries(PER_BAND)) {
    const pool = ok.filter((s) => s.band === band && s.real.length >= MIN_READINGS)
      .sort((a, b) => mealsWithCarbs(b) - mealsWithCarbs(a) || b.real.length - a.real.length || a.id.localeCompare(b.id));
    selected.push(...pool.slice(0, n));
  }
  const target = Object.values(PER_BAND).reduce((a, b) => a + b, 0);

  // 5. Rebuild the database from scratch, so running twice gives the same result.
  rmSync(abs(DB_FILE), { force: true });
  mkdirSync(abs("data/work"), { recursive: true });
  const db = openDb(abs(DB_FILE));
  const insP = db.prepare("INSERT INTO participants (id, a1c_pct, a1c_band, source_file, source_line) VALUES (?, ?, ?, ?, ?)");
  const insR = db.prepare("INSERT INTO readings (participant_id, ts, glucose_mg_dl, device, source_file, source_line) VALUES (?, ?, ?, 'dexcom', ?, ?)");
  const insM = db.prepare(
    "INSERT INTO meals (participant_id, ts, meal_type, calories_kcal, carbs_g, protein_g, fat_g, fiber_g, amount_consumed_pct, source_file, source_line) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insX = db.prepare("INSERT INTO rejects (participant_id, source_file, source_line, field, value, reason) VALUES (?, ?, ?, ?, ?, ?)");
  db.transaction(() => {
    for (const s of selected) {
      insP.run(s.id, s.a1c, s.band, BIO, bioById.get(s.id)?.line ?? null);
      for (const p of s.real) insR.run(s.id, p.ts, p.value, s.file, p.line);
      for (const m of s.meals) {
        insM.run(s.id, m.ts, m.type, m.calories, m.carbs, m.protein, m.fat, m.fiber, m.amount, s.file, m.line);
      }
      for (const x of s.rejects) insX.run(s.id, x.file, x.line, x.field, x.value, x.reason);
    }
  })();
  db.close();

  // 6. Record which participants were chosen and why. Every number carries a source.
  writeFileSync(abs(SUBSET_FILE), JSON.stringify({
    description: "Participants chosen for the GlucoTrace demo: in each A1c band, those with at least 2,592 real Dexcom readings, ranked by meals with a carbs value. Bands use common A1c cutoffs (external standard), not a diagnosis.",
    participants: selected.map((s) => ({
      id: s.id,
      a1c_band: s.band,
      a1c_pct: s.a1c,
      dexcom_real_readings: s.real.length,
      meals: s.meals.length,
      meals_with_carbs: mealsWithCarbs(s),
      source: `scripts/ingest.ts from ${s.file} and ${BIO}`,
    })),
  }, null, 2) + "\n");

  const sum = (list: Summary[], f: (s: Summary) => number) => list.reduce((a, s) => a + f(s), 0);
  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: {
      participant_folders: folders.length,
      bio_rows: bio.rows.length,
      ok: ok.length,
      empty: empty.length,
      error: errors.length,
      no_bio_row: noBio.length,
      selected: selected.length,
      dexcom_real_readings_stored: sum(selected, (s) => s.real.length),
      dexcom_interpolated_minutes_dropped: sum(selected, (s) => s.interpolated),
      meals_stored: sum(selected, (s) => s.meals.length),
      rejects_stored: sum(selected, (s) => s.rejects.length),
      rejects_all_participants: sum(all, (s) => s.rejects.length),
      days_rejected_no_grid: sum(all, (s) => s.daysRejected),
    },
    gates: [
      { name: "zip-matches-published-sha256", pass: published !== undefined && published === zipHash,
        detail: published === undefined ? "zip not listed in SHA256SUMS.txt" : undefined },
      { name: "no-participant-errors", pass: errors.length === 0,
        detail: errors.length ? `${errors.length} participant(s) with errors` : undefined },
      { name: "subset-complete", pass: selected.length === target, detail: `${selected.length} of ${target}` },
    ],
    outputs: [DB_FILE, SUBSET_FILE],
    notes: [
      `subset: ${selected.map((s) => s.id).join(", ")}`,
      ...empty.map((s) => `EMPTY ${s.id}: ${s.reason}`),
      ...errors.map((s) => `ERROR ${s.id}: ${s.reason}`),
      ...all.filter((s) => !selected.includes(s)).flatMap((s) => s.rejects.map((x) => `REJECT (not in subset) ${s.id} line ${x.line}: ${x.reason}`)),
    ],
  });

  console.log(`ingest: ${status} — ${ok.length} ok, ${empty.length} empty, ${errors.length} error; selected ${selected.length}`);
  console.log(`subset: ${selected.map((s) => `${s.id} (${s.band}, ${s.real.length} readings, ${mealsWithCarbs(s)} meals)`).join("; ")}`);
  console.log(`report: ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`ingest: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
