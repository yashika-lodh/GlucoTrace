import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { median, openDb, plausibilityIssues, PLAUSIBLE, type ExplainFacts } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Gate 5: plausibility audit of every computed meal in the full ingest database.
const DB_FILE = "data/work/glucotrace.sqlite";
const OUT_FILE = "output/plausibility-results.json";
const SOURCE = "scripts/plausibility.ts on data/work/glucotrace.sqlite (metrics table, from pnpm metrics)";
const abs = (p: string) => path.join(ROOT, p);

const run = startRun("plausibility", { inputs: [DB_FILE] });

try {
  if (!existsSync(abs(DB_FILE))) throw new Error(`${DB_FILE} not found: run pnpm ingest and pnpm metrics first`);
  const db = openDb(abs(DB_FILE));
  const rows = db.prepare(`SELECT m.meal_id, me.participant_id, me.ts, p.a1c_band, m.baseline_mg_dl, m.peak_mg_dl,
      m.time_to_peak_min, m.rise_mg_dl, m.no_rise, m.settle_status, m.settle_min
    FROM metrics m JOIN meals me ON me.id = m.meal_id JOIN participants p ON p.id = me.participant_id
    WHERE m.status = 'computed' ORDER BY me.participant_id, me.ts`).all() as {
    meal_id: number; participant_id: string; ts: string; a1c_band: string | null;
    baseline_mg_dl: number; peak_mg_dl: number; time_to_peak_min: number; rise_mg_dl: number;
    no_rise: number; settle_status: "settled" | "did_not_settle"; settle_min: number | null;
  }[];
  db.close();

  const audited = rows.map((r) => {
    const facts: ExplainFacts = {
      baseline: r.baseline_mg_dl, peak: r.peak_mg_dl, timeToPeakMin: r.time_to_peak_min, rise: r.rise_mg_dl,
      noRise: r.no_rise === 1, settleStatus: r.settle_status, settleMin: r.settle_min, peakAtWindowEnd: false,
    };
    return { key: `${r.participant_id} ${r.ts}`, band: r.a1c_band ?? "unknown", facts, issues: plausibilityIssues(facts) };
  });
  const flagged = audited.filter((a) => a.issues.length > 0);
  for (const a of flagged) console.log(`FLAG ${a.key}: ${a.issues.join("; ")}`);

  const bands = [...new Set(audited.map((a) => a.band))].sort().map((band) => {
    const inBand = audited.filter((a) => a.band === band);
    return {
      band, meals: inBand.length,
      median_baseline_mg_dl: median(inBand.map((a) => a.facts.baseline)),
      median_rise_mg_dl: median(inBand.map((a) => a.facts.rise)),
      source: SOURCE,
    };
  });
  for (const b of bands) console.log(`band ${b.band}: ${b.meals} meals, median baseline ${b.median_baseline_mg_dl} mg/dL, median rise ${b.median_rise_mg_dl} mg/dL`);

  writeFileSync(abs(OUT_FILE), JSON.stringify({
    source: SOURCE, bounds: { ...PLAUSIBLE, source: "src/core/plausibility.ts (my decisions)" },
    audited: audited.length, flagged: flagged.length,
    flags: flagged.map((a) => ({ key: a.key, issues: a.issues, source: SOURCE })),
    bands, bands_note: "observation only, not a validated finding: small sample, about 10 participants",
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { audited: audited.length, flagged: flagged.length },
    gates: [
      { name: "has-computed-meals", pass: audited.length > 0, detail: `${audited.length} computed meals` },
      { name: "no-implausible-values", pass: flagged.length === 0, detail: `${flagged.length} flagged` },
    ],
    outputs: [OUT_FILE],
  });
  console.log(`plausibility: ${status} — ${audited.length} audited, ${flagged.length} flagged; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`plausibility: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
