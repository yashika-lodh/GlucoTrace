import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ExplainFacts, ExplainSentence } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Gate 4: export every recorded sentence for a blind human review (no verifier results shown).
const RECORD_FILE = "data/fixtures/explanations.json";
const OUT_FILE = "eval/review/review.json";
const abs = (p: string) => path.join(ROOT, p);

const run = startRun("export-review", { inputs: [RECORD_FILE] });

try {
  if (existsSync(abs(OUT_FILE))) throw new Error(`${OUT_FILE} already exists; refusing to overwrite your review`);
  const { recordings } = JSON.parse(readFileSync(abs(RECORD_FILE), "utf8")) as {
    recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] | null }[];
  };
  const rows = recordings.flatMap((r) =>
    (r.sentences ?? []).map((s, i) => ({
      key: r.key, sentence: i + 1, text: s.text, cites: s.cites, facts: r.facts,
      verdict: "", note: "", source: "your-input",
    })),
  );
  mkdirSync(path.dirname(abs(OUT_FILE)), { recursive: true });
  writeFileSync(abs(OUT_FILE), JSON.stringify(rows, null, 2) + "\n");
  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { recordings: recordings.length, sentences: rows.length },
    gates: [{ name: "at-least-30-sentences", pass: rows.length >= 30, detail: `${rows.length} sentences` }],
    outputs: [OUT_FILE],
  });
  console.log(`export-review: ${status} — ${rows.length} sentences to ${OUT_FILE}; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`export-review: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
