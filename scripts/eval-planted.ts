import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { plantErrors, verifyExplanation, type ExplainFacts, type ExplainSentence } from "@glucotrace/core";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Gate 3: plant known errors in every recorded explanation; the verifier must catch each one.
const RECORD_FILE = "data/fixtures/explanations.json";
const OUT_FILE = "output/planted-results.json";
const SOURCE = "scripts/eval-planted.ts (src/core/planted.ts + src/core/verify.ts) on data/fixtures/explanations.json";
const abs = (p: string) => path.join(ROOT, p);

const run = startRun("eval-planted", { inputs: [RECORD_FILE] });

try {
  const { recordings } = JSON.parse(readFileSync(abs(RECORD_FILE), "utf8")) as {
    recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] }[];
  };

  const results = recordings.flatMap((r) =>
    plantErrors(r.sentences, r.facts).map((p) => {
      const v = verifyExplanation(p.sentences, p.facts);
      const failRules = v.issues.filter((x) => x.severity === "fail").map((x) => x.rule);
      const caught = p.expectRule ? !v.pass && failRules.includes(p.expectRule) : !v.pass;
      return { key: r.key, plant: p.name, expect_rule: p.expectRule, caught, fail_rules: failRules, source: SOURCE };
    }),
  );

  const expected = results.filter((r) => r.expect_rule);
  const missed = expected.filter((r) => !r.caught);
  const knownMisses = results.filter((r) => !r.expect_rule);
  for (const r of results) {
    const label = r.expect_rule ? (r.caught ? "CAUGHT" : "MISSED") : r.caught ? "caught (known-miss plant)" : "missed (known limit)";
    console.log(`${label} ${r.key} ${r.plant}`);
  }

  writeFileSync(abs(OUT_FILE), JSON.stringify({
    source: SOURCE, planted: expected.length, caught: expected.length - missed.length,
    missed: missed.length, known_miss_plants: knownMisses.length, results,
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: { planted: expected.length, caught: expected.length - missed.length, missed: missed.length, known_miss_plants: knownMisses.length },
    gates: [
      { name: "every-planted-error-caught", pass: missed.length === 0,
        detail: `${expected.length - missed.length} of ${expected.length} caught` + (missed.length ? `; missed: ${missed.map((m) => `${m.key} ${m.plant}`).join("; ")}` : "") },
    ],
    notes: [`${knownMisses.length} cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)`],
    outputs: [OUT_FILE],
  });
  console.log(`eval-planted: ${status} — ${expected.length - missed.length} of ${expected.length} caught; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`eval-planted: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
