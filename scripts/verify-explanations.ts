import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { verifyExplanation, type ExplainFacts, type ExplainSentence, type VerifyIssue } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Checks every recorded explanation against its facts, in code (docs/EXPLAINER.md). No model call.
const RECORD_FILE = "data/fixtures/explanations.json";
const OUT_FILE = "output/verify-results.json";
const SOURCE = "scripts/verify-explanations.ts on data/fixtures/explanations.json";
const abs = (p: string) => path.join(ROOT, p);

const run = startRun("verify-explanations", { inputs: [RECORD_FILE] });

try {
  const { recordings } = JSON.parse(readFileSync(abs(RECORD_FILE), "utf8")) as {
    recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] | null }[];
  };

  const results = recordings.map((r) => {
    const issues: VerifyIssue[] = r.sentences
      ? verifyExplanation(r.sentences, r.facts).issues
      : [{ where: "explanation", severity: "fail", rule: "parse", message: "reply did not parse" }];
    return { key: r.key, pass: !issues.some((x) => x.severity === "fail"), issues, source: SOURCE };
  });

  for (const r of results) {
    console.log(`${r.pass ? "PASS" : "FAIL"} ${r.key}`);
    for (const x of r.issues) console.log(`  ${x.severity} ${x.where} [${x.rule}] ${x.message}`);
  }

  const passed = results.filter((r) => r.pass).length;
  const warnings = results.reduce((n, r) => n + r.issues.filter((x) => x.severity === "warn").length, 0);
  writeFileSync(abs(OUT_FILE), JSON.stringify({
    source: SOURCE, checked: results.length, passed, failed: results.length - passed, warnings, results,
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { checked: results.length, passed, failed: results.length - passed, warnings },
    gates: [
      { name: "has-recordings", pass: results.length > 0, detail: `${results.length} recordings` },
      { name: "all-recordings-pass", pass: passed === results.length, detail: `${passed} of ${results.length} pass` },
    ],
    outputs: [OUT_FILE],
  });
  console.log(`verify-explanations: ${status} — ${passed} of ${results.length} pass, ${warnings} warnings; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`verify-explanations: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
