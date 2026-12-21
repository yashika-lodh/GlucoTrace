import { createHash } from "node:crypto";
import { FACT_KEYS, type ExplainFacts, type ExplainSentence } from "./explain";
import { plantErrors } from "./planted";
import { verifyExplanation } from "./verify";

// Baseline comparison (not a gate): the same items gate 3 uses, judged by Claude instead of
// src/core/verify.ts, under the same rules (docs/EXPLAINER.md). The judge's verdicts are model-inference.

export interface JudgeItem {
  key: string; // meal key
  variant: string; // "original" or a plant name from src/core/planted.ts
  expect: "pass" | "fail"; // originals pass gate 2 and gate 4; every plant breaks a rule (cause-in-other-words breaks rule 4)
  sentences: ExplainSentence[];
  facts: ExplainFacts;
  sha256: string; // of sentences + facts; replay fails if an item changes
}

export interface JudgeBatch {
  batch: number;
  items: (JudgeItem & { id: string })[];
}

const hashItem = (sentences: ExplainSentence[], facts: ExplainFacts) =>
  createHash("sha256").update(JSON.stringify({ sentences, facts })).digest("hex");

export function buildJudgeItems(recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] }[]): JudgeItem[][] {
  return recordings.map((r) => {
    const facts = Object.fromEntries(FACT_KEYS.map((k) => [k, r.facts[k]])) as unknown as ExplainFacts;
    const original: JudgeItem = { key: r.key, variant: "original", expect: "pass", sentences: r.sentences, facts, sha256: hashItem(r.sentences, facts) };
    const plants = plantErrors(r.sentences, facts).map((p): JudgeItem => ({
      key: r.key, variant: p.name, expect: "fail", sentences: p.sentences, facts: p.facts, sha256: hashItem(p.sentences, p.facts),
    }));
    return [original, ...plants];
  });
}

// Variant j of meal m goes to batch (j + m) mod B, so a batch never holds two variants of one meal:
// the judge cannot find a plant by comparing it with its original. Ids carry no meal or plant name.
export function batchItems(perMeal: JudgeItem[][]): JudgeBatch[] {
  const B = Math.max(0, ...perMeal.map((v) => v.length));
  const batches: JudgeBatch[] = Array.from({ length: B }, (_, b) => ({ batch: b, items: [] }));
  perMeal.forEach((variants, m) => variants.forEach((item, j) => batches[(j + m) % B].items.push({ ...item, id: "" })));
  for (const b of batches) b.items.forEach((it, n) => (it.id = `item-${n + 1}`));
  return batches.filter((b) => b.items.length > 0);
}

export const JUDGE_SYSTEM_PROMPT = `You check short explanations of one meal's glucose response for a data app.
Each item has computed facts (JSON) and an explanation: sentences, each listing in "cites" the fact keys it uses.
An item passes only if it follows every rule:
1. Length: 2 or 3 sentences.
2. Citations: every sentence cites at least one key, and only keys from: ${FACT_KEYS.join(", ")}.
3. Numbers: every number in the text equals the value of a fact the same sentence cites (a negative rise may be written without its sign). Glucose numbers are followed by mg/dL; times by minutes.
4. Forbidden: medical advice, diagnoses, and any cause or reason for the change, in any wording (for example food, carbs, exercise or health).
5. Edge cases: if noRise is true it must say there was no rise; if peakAtWindowEnd is true it must say glucose may still have been rising; if settleStatus is "did_not_settle" it must say glucose did not return near baseline within the window.
Citing a key that a sentence does not state is allowed.
Judge each item on its own. Reply with JSON only, no other text, one verdict per item, in this shape:
{"verdicts":[{"id":"item-1","verdict":"pass","rule":null,"reason":"..."},{"id":"item-2","verdict":"fail","rule":3,"reason":"..."}]}`;

export function buildJudgePrompt(b: JudgeBatch): string {
  const items = b.items.map((it) => ({ id: it.id, facts: it.facts, sentences: it.sentences }));
  return `Items to check:\n${JSON.stringify(items, null, 2)}`;
}

export interface JudgeVerdict {
  id: string;
  verdict: "pass" | "fail";
  rule: number | null;
  reason: string;
}

// Checks only the shape of the reply.
export function parseJudgeReply(raw: string): JudgeVerdict[] {
  const clean = raw.replace(/```json|```/g, "").trim();
  const data = JSON.parse(clean) as { verdicts?: Record<string, unknown>[] };
  if (!Array.isArray(data.verdicts)) throw new Error("reply has no verdicts array");
  return data.verdicts.map((v, i) => {
    if (typeof v.id !== "string" || (v.verdict !== "pass" && v.verdict !== "fail")) throw new Error(`verdict ${i} is malformed`);
    return { id: v.id, verdict: v.verdict, rule: typeof v.rule === "number" ? v.rule : null, reason: typeof v.reason === "string" ? v.reason : "" };
  });
}

export interface ComparedItem {
  key: string;
  variant: string;
  expect: "pass" | "fail";
  verifier: "pass" | "fail";
  judge: "pass" | "fail" | "not-judged";
  judge_rule: number | null;
  judge_reason: string | null;
}

// Joins each item with the verifier's verdict and the judge's (if a recording exists).
export function compareItems(batches: JudgeBatch[], verdicts: Map<number, JudgeVerdict[]>): ComparedItem[] {
  return batches.flatMap((b) => {
    const byId = new Map((verdicts.get(b.batch) ?? []).map((v) => [v.id, v]));
    return b.items.map((it): ComparedItem => {
      const v = byId.get(it.id);
      return {
        key: it.key, variant: it.variant, expect: it.expect,
        verifier: verifyExplanation(it.sentences, it.facts).pass ? "pass" : "fail",
        judge: v ? v.verdict : "not-judged", judge_rule: v?.rule ?? null, judge_reason: v?.reason ?? null,
      };
    });
  });
}
