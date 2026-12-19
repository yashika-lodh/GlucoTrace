import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compareHandCheck, HANDCHECK_TOLERANCE, parseHandcheckCsv, type HandCheck, type HandCheckMeal, type MealMetrics } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const HAND = "eval/hand_checks.json";
const MEALS = "eval/handcheck/meals.json";
const OUT = "output/handcheck-results.json";
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const CODE_SOURCE = "src/core/metrics.ts via scripts/eval-handcheck.ts";
// Every nested object with numbers needs its own source (pnpm check, honesty).
const withSource = (c: MealMetrics) =>
  c.status === "computed"
    ? { ...c, settle: { ...c.settle, source: CODE_SOURCE }, source: CODE_SOURCE }
    : { ...c, source: CODE_SOURCE };
const run = startRun("eval-handcheck", { inputs: [HAND, MEALS] });

try {
  const hand = JSON.parse(read(HAND)) as HandCheck[];
  const meals = JSON.parse(read(MEALS)) as HandCheckMeal[];
  const results = hand.map((h) => {
    const meal = meals.find((m) => m.meal_id === h.meal_id);
    if (!meal) return { meal_id: h.meal_id, pass: false, diffs: ["meal not in meals.json"], hand: h, code: null };
    const r = compareHandCheck(h, meal, parseHandcheckCsv(read(`eval/handcheck/meal-${h.meal_id}.csv`)));
    return { meal_id: h.meal_id, pass: r.pass, diffs: r.diffs, hand: h, code: r.code };
  });

  console.log("meal_id  result  differences");
  for (const r of results) console.log(`${String(r.meal_id).padEnd(8)} ${r.pass ? "PASS  " : "FAIL  "}  ${r.diffs.join("; ") || "-"}`);
  const passed = results.filter((r) => r.pass).length;

  writeFileSync(path.join(ROOT, OUT), JSON.stringify({
    description: "Gate 1: my hand-calculated meal metrics vs the code (src/core/metrics.ts), per docs/METRICS.md.",
    tolerance: { mg_dl: HANDCHECK_TOLERANCE.mgDl, minutes: HANDCHECK_TOLERANCE.minutes, source: "docs/METRICS.md" },
    results: results.map((r) => ({
      meal_id: r.meal_id, pass: r.pass, diffs: r.diffs, source: "scripts/eval-handcheck.ts",
      hand: r.hand,
      code: r.code ? withSource(r.code) : null,
    })),
    summary: { passed, total: results.length, source: "scripts/eval-handcheck.ts" },
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { meals: results.length, passed, failed: results.length - passed },
    gates: [{ name: "all-ten-match", pass: results.length === 10 && passed === 10, detail: `${passed} of ${results.length}` }],
    outputs: [OUT],
    notes: results.filter((r) => !r.pass).map((r) => `FAIL meal ${r.meal_id}: ${r.diffs.join("; ")}`),
  });
  console.log(`eval-handcheck: ${status} — ${passed} of ${results.length} match (report ${reportPath})`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`eval-handcheck: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
