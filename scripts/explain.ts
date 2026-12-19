import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  buildPrompt, EXPLAINER_SYSTEM_PROMPT, explainableMeals, FACT_KEYS, loadFixture, openDb, parseExplanation,
  type ExplainFacts, type ExplainSentence, type Fixture,
} from "@glucotrace/core";
import { askClaude } from "./lib/claude";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

// --mode live   calls claude -p for each computed fixture meal and records the replies
// --mode replay reads the recordings (no model call) and checks them against today's computed facts
// --limit N     live mode only: explain the first N meals

const FIXTURE_FILE = "data/fixtures/cgmacros-fixture.json";
const RECORD_FILE = "data/fixtures/explanations.json";
const FACTS_SOURCE = "src/core/metrics.ts on data/fixtures/cgmacros-fixture.json via scripts/explain.ts";
const abs = (p: string) => path.join(ROOT, p);

const argv = process.argv.slice(2);
const opt = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const mode = opt("mode") ?? "replay";
const limit = Number(opt("limit") ?? Infinity);

interface Recording {
  key: string;
  participant_id: string;
  meal_ts: string;
  facts: ExplainFacts & { source: string };
  model: string;
  session_id: string;
  recorded_at: string;
  prompt_sha256: string;
  raw: string;
  sentences: ExplainSentence[] | null;
  parse_error: string | null;
  source: string;
}

const run = startRun("explain", { args: argv, inputs: [FIXTURE_FILE, RECORD_FILE] });

try {
  if (mode !== "live" && mode !== "replay") throw new Error(`--mode must be live or replay, got ${mode}`);

  const db = openDb();
  loadFixture(db, JSON.parse(readFileSync(abs(FIXTURE_FILE), "utf8")) as Fixture);
  const meals = explainableMeals(db);
  db.close();

  const promptSha = createHash("sha256").update(EXPLAINER_SYSTEM_PROMPT).digest("hex");
  const saved: Recording[] = existsSync(abs(RECORD_FILE))
    ? (JSON.parse(readFileSync(abs(RECORD_FILE), "utf8")) as { recordings: Recording[] }).recordings
    : [];

  if (mode === "live") {
    const byKey = new Map(saved.map((r) => [r.key, r]));
    let called = 0;
    let parseErrors = 0;
    for (const m of meals.slice(0, limit)) {
      const reply = askClaude(EXPLAINER_SYSTEM_PROMPT, buildPrompt(m.facts));
      called++;
      let sentences: ExplainSentence[] | null = null;
      let parseError: string | null = null;
      try {
        sentences = parseExplanation(reply.text);
      } catch (e) {
        parseError = (e as Error).message;
        parseErrors++;
      }
      byKey.set(m.key, {
        key: m.key, participant_id: m.participant_id, meal_ts: m.meal_ts,
        facts: { ...m.facts, source: FACTS_SOURCE },
        model: reply.model, session_id: reply.sessionId, recorded_at: new Date().toISOString(),
        prompt_sha256: promptSha, raw: reply.text, sentences, parse_error: parseError,
        source: `claude -p (${reply.model}) via scripts/explain.ts --mode live`,
      });
      console.log(`${m.key}: ${sentences ? `${sentences.length} sentences` : `PARSE ERROR ${parseError}`}`);
    }
    const recordings = [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
    writeFileSync(
      abs(RECORD_FILE),
      JSON.stringify({ source: "recorded claude -p replies, see docs/EXPLAINER.md", recordings }, null, 2) + "\n",
    );
    const { status, reportPath } = finishRun(run, {
      status: "ok",
      counts: { computed_meals: meals.length, called, parse_errors: parseErrors, recorded_total: recordings.length },
      gates: [{ name: "every-reply-parsed", pass: parseErrors === 0, detail: `${parseErrors} of ${called} failed to parse` }],
      outputs: [RECORD_FILE],
    });
    console.log(`explain live: ${status} — ${called} called, ${parseErrors} parse errors, ${recordings.length} recorded; report ${reportPath}`);
    process.exit(status === "ok" ? 0 : 1);
  } else {
    const current = new Map(meals.map((m) => [m.key, m.facts]));
    const drift = saved.filter((r) => {
      const f = current.get(r.key);
      return !f || !FACT_KEYS.every((k) => f[k] === r.facts[k]);
    });
    const oldPrompt = saved.filter((r) => r.prompt_sha256 !== promptSha);
    const unparsed = saved.filter((r) => !r.sentences);
    for (const r of saved) {
      console.log(`\n${r.key} (${r.model})`);
      for (const s of r.sentences ?? []) console.log(`  - ${s.text} [${s.cites.join(", ")}]`);
    }
    const { status, reportPath } = finishRun(run, {
      status: "ok",
      counts: { recordings: saved.length, drift: drift.length, old_prompt: oldPrompt.length, unparsed: unparsed.length },
      gates: [
        { name: "has-recordings", pass: saved.length > 0, detail: `${saved.length} recordings` },
        { name: "facts-unchanged", pass: drift.length === 0, detail: drift.map((r) => r.key).join("; ") || "none" },
        { name: "prompt-unchanged", pass: oldPrompt.length === 0, detail: `${oldPrompt.length} recorded with an older prompt` },
        { name: "all-parsed", pass: unparsed.length === 0, detail: `${unparsed.length} unparsed` },
      ],
    });
    console.log(`\nexplain replay: ${status} — ${saved.length} recordings; report ${reportPath}`);
    process.exit(status === "ok" ? 0 : 1);
  }
} catch (e) {
  const { reportPath } = finishRun(run, { status: "failed", notes: [`crashed: ${(e as Error).message}`] });
  console.error(`explain: failed — ${(e as Error).message} (report ${reportPath})`);
  process.exit(1);
}
