import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ExplainSentence } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Gate 4 summary: my human verdicts on every recorded sentence, compared with the verifier.
const REVIEW_FILE = "eval/review/review.json";
const RECORD_FILE = "data/fixtures/explanations.json";
const VERIFY_FILE = "output/verify-results.json";
const OUT_FILE = "output/review-results.json";
const SOURCE = "scripts/eval-review.ts on eval/review/review.json (my verdicts) and output/verify-results.json";
const VERDICTS = ["accurate", "misleading", "wrong"];
const abs = (p: string) => path.join(ROOT, p);
const read = (p: string) => JSON.parse(readFileSync(abs(p), "utf8"));

const run = startRun("eval-review", { inputs: [REVIEW_FILE, RECORD_FILE, VERIFY_FILE] });

try {
  const rows = read(REVIEW_FILE) as { key: string; sentence: number; text: string; verdict: string; note: string }[];
  const { recordings } = read(RECORD_FILE) as { recordings: { key: string; sentences: ExplainSentence[] | null }[] };
  const verify = read(VERIFY_FILE) as { results: { key: string; pass: boolean }[] };

  const id = (key: string, n: number, text: string) => `${key}|${n}|${text}`;
  const recorded = new Set(recordings.flatMap((r) => (r.sentences ?? []).map((s, i) => id(r.key, i + 1, s.text))));
  const reviewed = new Set(rows.map((r) => id(r.key, r.sentence, r.text)));
  const stale = rows.filter((r) => !recorded.has(id(r.key, r.sentence, r.text)));
  const unreviewed = [...recorded].filter((k) => !reviewed.has(k));

  const invalid = rows.filter((r) => !VERDICTS.includes(r.verdict));
  const flagged = rows.filter((r) => r.verdict === "misleading" || r.verdict === "wrong");
  const noNote = flagged.filter((r) => !r.note.trim());
  const passedKeys = new Set(verify.results.filter((r) => r.pass).map((r) => r.key));
  const afterPass = rows.filter((r) => passedKeys.has(r.key));
  const flaggedAfterPass = flagged.filter((r) => passedKeys.has(r.key));
  const count = (v: string) => rows.filter((r) => r.verdict === v).length;

  for (const r of flagged) console.log(`${r.verdict.toUpperCase()} ${r.key} sentence ${r.sentence}: "${r.text}"\n  my note: ${r.note}`);

  writeFileSync(abs(OUT_FILE), JSON.stringify({
    source: SOURCE,
    reviewed: rows.length - invalid.length,
    accurate: count("accurate"),
    misleading: count("misleading"),
    wrong: count("wrong"),
    verifier_passed_sentences: afterPass.length,
    flagged_after_verifier_pass: flaggedAfterPass.length,
    flagged: flagged.map((r) => ({ key: r.key, sentence: r.sentence, text: r.text, verdict: r.verdict, note: r.note, source: SOURCE })),
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: {
      reviewed: rows.length - invalid.length, accurate: count("accurate"), misleading: count("misleading"),
      wrong: count("wrong"), verifier_passed_sentences: afterPass.length, flagged_after_verifier_pass: flaggedAfterPass.length,
    },
    gates: [
      { name: "every-sentence-has-verdict", pass: invalid.length === 0, detail: `${invalid.length} missing or invalid` },
      { name: "at-least-30-reviewed", pass: rows.length - invalid.length >= 30, detail: `${rows.length - invalid.length} reviewed` },
      { name: "flagged-have-notes", pass: noNote.length === 0, detail: `${noNote.length} flagged without a note` },
      { name: "review-matches-recordings", pass: stale.length === 0 && unreviewed.length === 0,
        detail: `${stale.length} stale, ${unreviewed.length} unreviewed` },
    ],
    outputs: [OUT_FILE],
  });
  console.log(`\neval-review: ${status} — ${count("accurate")} accurate, ${count("misleading")} misleading, ${count("wrong")} wrong; `
    + `${flaggedAfterPass.length} of ${afterPass.length} verifier-passed sentences flagged by me; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`eval-review: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
