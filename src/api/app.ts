import express from "express";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  computeMealMetrics, factsFor, loadFixture, METRIC_RULES, openDb, verifyExplanation,
  type ExplainSentence, type Fixture, type MealRef, type Reading,
} from "@glucotrace/core";

// Read-only API over the committed fixture and recordings (docs/AGENTS.md: read-only, zod on input,
// parameterized SQL, every number with its source). Needs no database file and no raw data.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE = "data/fixtures/cgmacros-fixture.json";
const RECORDINGS = "data/fixtures/explanations.json";
const GATE_FILES = {
  handcheck: "output/handcheck-results.json",
  verifier: "output/verify-results.json",
  planted: "output/planted-results.json",
  review: "output/review-results.json",
  plausibility: "output/plausibility-results.json",
} as const;

const Pid = z.string().regex(/^CGMacros-\d{3}$/);
const Ts = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const toMin = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;

interface Recording { key: string; model: string; recorded_at: string; sentences: ExplainSentence[] | null }
interface ReadingRow { id: number; ts: string; glucose_mg_dl: number; source_file: string; source_line: number }
interface MealRow { id: number; ts: string; meal_type: string; source_file: string; source_line: number }

export function createApp(root = ROOT) {
  const read = (p: string) => JSON.parse(readFileSync(path.join(root, p), "utf8"));
  const db = openDb();
  loadFixture(db, read(FIXTURE) as Fixture);
  const recordings = new Map((read(RECORDINGS) as { recordings: Recording[] }).recordings.map((r) => [r.key, r]));

  const participants = db.prepare("SELECT id, a1c_pct, a1c_band FROM participants ORDER BY id").all() as
    { id: string; a1c_pct: number | null; a1c_band: string | null }[];
  const readingsQ = db.prepare(
    "SELECT id, ts, glucose_mg_dl, source_file, source_line FROM readings WHERE participant_id = ? ORDER BY ts");
  const mealsQ = db.prepare(
    "SELECT id, ts, meal_type, source_file, source_line FROM meals WHERE participant_id = ? ORDER BY ts");
  const readingsFor = (pid: string) => readingsQ.all(pid) as ReadingRow[];
  const mealsFor = (pid: string) => mealsQ.all(pid) as MealRow[];
  const asReadings = (rows: ReadingRow[]): Reading[] => rows.map((r) => ({ id: r.id, ts: r.ts, glucose: r.glucose_mg_dl }));
  const asRefs = (rows: MealRow[]): MealRef[] => rows.map((m) => ({ id: m.id, ts: m.ts }));
  const known = (pid: string) => participants.some((p) => p.id === pid);

  const app = express();
  app.disable("x-powered-by");

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/participants", (_req, res) => {
    res.json({
      participants: participants.map((p) => ({
        id: p.id, a1c_pct: p.a1c_pct, a1c_band: p.a1c_band, source: `record: CGMacros bio.csv, via ${FIXTURE}`,
      })),
    });
  });

  app.get("/api/participants/:id/timeline", (req, res) => {
    const pid = Pid.safeParse(req.params.id);
    if (!pid.success) return res.status(400).json({ error: "bad participant id" });
    if (!known(pid.data)) return res.status(404).json({ error: "unknown participant" });
    const rows = readingsFor(pid.data);
    const meals = mealsFor(pid.data);
    const readings = asReadings(rows);
    const refs = asRefs(meals);
    res.json({
      participant_id: pid.data,
      readings: rows.map((r) => ({
        id: r.id, ts: r.ts, glucose_mg_dl: r.glucose_mg_dl, source: `record: ${r.source_file} line ${r.source_line}`,
      })),
      meals: meals.map((m) => {
        const metrics = computeMealMetrics({ id: m.id, ts: m.ts }, refs, readings);
        return {
          ts: m.ts, meal_type: m.meal_type, status: metrics.status,
          skip: metrics.status === "skipped" ? metrics.skip : null,
          skip_reason: metrics.status === "skipped" ? metrics.reason : null,
          response: metrics.status === "computed"
            ? { rise_mg_dl: metrics.rise, source: "script-output: src/core/metrics.ts" }
            : null,
          has_explanation: recordings.has(`${pid.data} ${m.ts}`),
          source: `record: ${m.source_file} line ${m.source_line}`,
        };
      }),
    });
  });

  app.get("/api/participants/:id/meals/:ts", (req, res) => {
    const pid = Pid.safeParse(req.params.id);
    const ts = Ts.safeParse(req.params.ts);
    if (!pid.success || !ts.success) return res.status(400).json({ error: "bad participant id or meal time" });
    if (!known(pid.data)) return res.status(404).json({ error: "unknown participant" });
    const meals = mealsFor(pid.data);
    const meal = meals.find((m) => m.ts === ts.data);
    if (!meal) return res.status(404).json({ error: "unknown meal" });

    const metrics = computeMealMetrics({ id: meal.id, ts: meal.ts }, asRefs(meals), asReadings(readingsFor(pid.data)));
    const base = {
      participant_id: pid.data, ts: meal.ts, meal_type: meal.meal_type,
      meal_source: `record: ${meal.source_file} line ${meal.source_line}`,
    };
    if (metrics.status === "skipped") {
      const t = toMin(meal.ts);
      const nearby = meals
        .filter((m) => m.id !== meal.id && Math.abs(toMin(m.ts) - t) <= METRIC_RULES.overlapMin)
        .map((m) => ({ ts: m.ts, meal_type: m.meal_type }));
      return res.json({
        ...base, status: "skipped", skip: metrics.skip, skip_reason: metrics.reason, nearby_meals: nearby,
        rule: { overlap_min: METRIC_RULES.overlapMin, source: "script-output: METRIC_RULES in src/core/metrics.ts" },
        explanation: null,
      });
    }
    const facts = factsFor(metrics)!;
    const rec = recordings.get(`${pid.data} ${meal.ts}`);
    let explanation = null;
    if (rec?.sentences) {
      // Re-checked on every request, so a stale recording shows as failed rather than verified.
      const v = verifyExplanation(rec.sentences, facts);
      explanation = {
        model: rec.model, recorded_at: rec.recorded_at, pass: v.pass,
        label: v.pass ? "verified" : "failed verification",
        source: `model-inference (${rec.model}), checked by src/core/verify.ts`,
        sentences: rec.sentences.map((s, i) => ({
          text: s.text, cites: s.cites, issues: v.issues.filter((x) => x.where === `sentence ${i + 1}`),
        })),
        explanation_issues: v.issues.filter((x) => x.where === "explanation"),
      };
    }
    res.json({
      ...base,
      status: "computed",
      facts: { ...facts, unit_glucose: "mg/dL", unit_time: "minutes", source: "script-output: src/core/metrics.ts on the committed fixture" },
      cited_reading_ids: {
        baseline: metrics.baselineIds,
        peak: [metrics.peakId],
        settle: metrics.settle.status === "settled" ? [metrics.settle.readingId] : [],
        source: "script-output: src/core/metrics.ts",
      },
      windows: {
        baseline_min: METRIC_RULES.baselineWindowMin, peak_min: METRIC_RULES.peakWindowMin,
        settle_min: METRIC_RULES.settleWindowMin, settle_margin_mg_dl: METRIC_RULES.settleMarginMgDl,
        source: "script-output: METRIC_RULES in src/core/metrics.ts (docs/METRICS.md)",
      },
      explanation,
    });
  });

  app.get("/api/gates", (_req, res) => {
    const gates = Object.entries(GATE_FILES).map(([name, file]) => {
      if (!existsSync(path.join(root, file))) return { name, file, available: false };
      const data = read(file) as Record<string, unknown>;
      const summary = Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v !== "object" || v === null));
      const results = Array.isArray(data.results) ? (data.results as { pass?: unknown }[]) : null;
      const counts = name === "handcheck" && results
        ? { matched: results.filter((r) => r.pass === true).length, total: results.length }
        : {};
      return { name, file, available: true, source: `script-output: ${file}`, ...summary, ...counts };
    });
    res.json({ gates });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "not found" });
  });

  return app;
}
