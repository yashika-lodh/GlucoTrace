import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  batchItems, buildJudgeItems, buildJudgePrompt, compareItems, JUDGE_SYSTEM_PROMPT, parseJudgeReply,
  type ExplainFacts, type ExplainSentence, type JudgeVerdict,
} from "@glucotrace/core";
import { askClaude } from "./lib/claude";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// Baseline comparison, not a gate: Claude as a judge on the gate 3 items vs src/core/verify.ts.
// --mode replay (default) reads the recorded judge replies (no model call) and writes the comparison
// --mode live --limit N   judges the next N batches that have no recording yet (one claude -p call each)

const EXPLANATIONS = "data/fixtures/explanations.json";
const RECORD_FILE = "data/fixtures/judge-baseline.json";
const OUT_FILE = "output/judge-baseline-results.json";
const SOURCE = "scripts/judge-baseline.ts (src/core/judge.ts) on data/fixtures/explanations.json and data/fixtures/judge-baseline.json";
const abs = (p: string) => path.join(ROOT, p);

const argv = process.argv.slice(2);
const opt = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const mode = opt("mode") ?? "replay";
const limit = Number(opt("limit") ?? 0);

interface Recording {
  batch: number;
  items: { id: string; key: string; variant: string; sha256: string }[];
  model: string;
  session_id: string;
  recorded_at: string;
  prompt_sha256: string;
  raw: string;
  verdicts: JudgeVerdict[] | null;
  parse_error: string | null;
  source: string;
}

const run = startRun("judge-baseline", { args: argv, inputs: [EXPLANATIONS, RECORD_FILE] });

try {
  if (mode !== "live" && mode !== "replay") throw new Error(`--mode must be live or replay, got ${mode}`);
  if (mode === "live" && !(limit > 0)) throw new Error("live mode needs --limit N (read each batch before running more)");

  const { recordings: explanations } = JSON.parse(readFileSync(abs(EXPLANATIONS), "utf8")) as {
    recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] }[];
  };
  const batches = batchItems(buildJudgeItems(explanations));
  const promptSha = createHash("sha256").update(JUDGE_SYSTEM_PROMPT).digest("hex");
  const saved: Recording[] = existsSync(abs(RECORD_FILE))
    ? (JSON.parse(readFileSync(abs(RECORD_FILE), "utf8")) as { recordings: Recording[] }).recordings
    : [];
  const byBatch = new Map(saved.map((r) => [r.batch, r]));

  if (mode === "live") {
    const todo = batches.filter((b) => !byBatch.has(b.batch)).slice(0, limit);
    let parseErrors = 0;
    for (const b of todo) {
      const reply = askClaude(JUDGE_SYSTEM_PROMPT, buildJudgePrompt(b));
      let verdicts: JudgeVerdict[] | null = null;
      let parseError: string | null = null;
      try {
        verdicts = parseJudgeReply(reply.text);
      } catch (e) {
        parseError = (e as Error).message;
        parseErrors++;
      }
      byBatch.set(b.batch, {
        batch: b.batch, items: b.items.map((it) => ({ id: it.id, key: it.key, variant: it.variant, sha256: it.sha256 })),
        model: reply.model, session_id: reply.sessionId, recorded_at: new Date().toISOString(), prompt_sha256: promptSha,
        raw: reply.text, verdicts, parse_error: parseError,
        source: `model-inference: claude -p (${reply.model}) via scripts/judge-baseline.ts --mode live`,
      });
      console.log(`batch ${b.batch}: ${b.items.length} items, ${verdicts ? `${verdicts.length} verdicts` : `PARSE ERROR ${parseError}`}`);
    }
    const recordings = [...byBatch.values()].sort((a, b) => a.batch - b.batch);
    writeFileSync(abs(RECORD_FILE), JSON.stringify({ source: "recorded claude -p judge replies, see docs/EXPLAINER.md (Baseline)", recordings }, null, 2) + "\n");
    const { status, reportPath } = finishRun(run, {
      status: "ok",
      counts: { called: todo.length, parse_errors: parseErrors, recorded_batches: recordings.length, total_batches: batches.length },
      gates: [{ name: "every-reply-parsed", pass: parseErrors === 0, detail: `${parseErrors} of ${todo.length} failed to parse` }],
      outputs: [RECORD_FILE],
    });
    console.log(`judge-baseline live: ${status} — ${todo.length} called, ${parseErrors} parse errors, ${recordings.length} of ${batches.length} batches recorded; report ${reportPath}`);
    process.exit(status === "ok" ? 0 : 1);
  }

  // Replay: a recording counts only if its items and prompt are unchanged.
  const current = new Map(batches.map((b) => [b.batch, b]));
  const stale = saved.filter((r) => {
    const b = current.get(r.batch);
    return !b || r.prompt_sha256 !== promptSha || b.items.length !== r.items.length ||
      b.items.some((it, n) => it.id !== r.items[n].id || it.sha256 !== r.items[n].sha256);
  });
  const unparsed = saved.filter((r) => !r.verdicts);
  const usable = new Map(saved.filter((r) => !stale.includes(r) && r.verdicts).map((r) => [r.batch, r.verdicts!]));
  const items = compareItems(batches, usable);
  const judged = items.filter((i) => i.judge !== "not-judged");

  const tally = (rows: typeof items, who: "verifier" | "judge") => rows.filter((r) => r[who] === "fail").length;
  const originals = judged.filter((i) => i.expect === "pass");
  const plants = judged.filter((i) => i.expect === "fail");
  const kinds = [...new Set(items.filter((i) => i.expect === "fail").map((i) => i.variant))];
  const byKind = kinds.map((k) => {
    const rows = plants.filter((p) => p.variant === k);
    return { plant: k, judged: rows.length, verifier_caught: tally(rows, "verifier"), judge_caught: tally(rows, "judge"), source: SOURCE };
  });
  const disagreements = judged.filter((i) => i.verifier !== i.judge).map((i) => ({ ...i, source: SOURCE }));

  for (const k of byKind) console.log(`${k.plant.padEnd(22)} judged ${String(k.judged).padStart(2)}  verifier caught ${String(k.verifier_caught).padStart(2)}  judge caught ${String(k.judge_caught).padStart(2)}`);
  console.log(`${"originals (should pass)".padEnd(22)} judged ${String(originals.length).padStart(2)}  verifier rejected ${tally(originals, "verifier")}  judge rejected ${tally(originals, "judge")}`);
  for (const d of disagreements) console.log(`DISAGREE ${d.key} ${d.variant}: verifier ${d.verifier}, judge ${d.judge} — ${d.judge_reason}`);

  writeFileSync(abs(OUT_FILE), JSON.stringify({
    source: SOURCE,
    note: "Baseline comparison, not a gate. Judge verdicts are model-inference from one run each; verifier verdicts are script-output.",
    items_total: items.length, items_judged: judged.length, batches_total: batches.length, batches_recorded: usable.size,
    originals: { judged: originals.length, verifier_rejected: tally(originals, "verifier"), judge_rejected: tally(originals, "judge"), source: SOURCE },
    plants: { judged: plants.length, verifier_caught: tally(plants, "verifier"), judge_caught: tally(plants, "judge"), source: SOURCE },
    by_plant: byKind, disagreements,
  }, null, 2) + "\n");

  const { status, reportPath } = finishRun(run, {
    status: "ok",
    counts: {
      items_total: items.length, items_judged: judged.length, plants_judged: plants.length,
      verifier_caught: tally(plants, "verifier"), judge_caught: tally(plants, "judge"),
      originals_judged: originals.length, judge_rejected_originals: tally(originals, "judge"), disagreements: disagreements.length,
    },
    gates: [
      { name: "has-recordings", pass: saved.length > 0, detail: `${saved.length} of ${batches.length} batches recorded` },
      { name: "recordings-unchanged", pass: stale.length === 0, detail: stale.map((r) => `batch ${r.batch}`).join("; ") || "none" },
      { name: "all-parsed", pass: unparsed.length === 0, detail: `${unparsed.length} unparsed` },
    ],
    notes: [judged.length < items.length ? `${items.length - judged.length} of ${items.length} items not judged yet` : "all items judged"],
    outputs: [OUT_FILE],
  });
  console.log(`judge-baseline: ${status} — ${judged.length} of ${items.length} items judged; plants caught: verifier ${tally(plants, "verifier")}, judge ${tally(plants, "judge")} of ${plants.length}; originals rejected by judge: ${tally(originals, "judge")} of ${originals.length}; report ${reportPath}`);
  process.exit(status === "ok" ? 0 : 1);
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`judge-baseline: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
