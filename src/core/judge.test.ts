import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExplainFacts, ExplainSentence } from "./explain";
import { batchItems, buildJudgeItems, buildJudgePrompt, compareItems, JUDGE_SYSTEM_PROMPT, parseJudgeReply } from "./judge";

const dir = path.dirname(fileURLToPath(import.meta.url));
const fixture = (p: string) => path.resolve(dir, "../../data/fixtures", p);
const { recordings } = JSON.parse(readFileSync(fixture("explanations.json"), "utf8")) as {
  recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] }[];
};
const perMeal = buildJudgeItems(recordings);
const batches = batchItems(perMeal);
const all = batches.flatMap((b) => b.items);

describe("judge baseline items and batches", () => {
  it("holds every original and every gate 3 plant exactly once", () => {
    expect(all.length).toBe(perMeal.flat().length);
    expect(all.filter((i) => i.expect === "pass").length).toBe(recordings.length);
    expect(new Set(all.map((i) => `${i.key}|${i.variant}`)).size).toBe(all.length);
  });
  it("never puts two variants of one meal in the same batch", () => {
    for (const b of batches) expect(new Set(b.items.map((i) => i.key)).size, `batch ${b.batch}`).toBe(b.items.length);
  });
  it("shows the judge no meal key, plant name or expected verdict", () => {
    for (const b of batches) {
      const prompt = buildJudgePrompt(b);
      for (const it of b.items) {
        expect(prompt).not.toContain(it.key);
        if (it.variant !== "original") expect(prompt).not.toContain(it.variant);
      }
      expect(prompt).not.toMatch(/"expect"|"variant"|"sha256"/);
    }
  });
  it("marks items not judged when there is no recording", () => {
    const rows = compareItems(batches, new Map());
    expect(rows.every((r) => r.judge === "not-judged")).toBe(true);
    expect(rows.filter((r) => r.expect === "pass").every((r) => r.verifier === "pass")).toBe(true);
  });
  it("joins a verdict to its item by batch and id", () => {
    const b = batches[0];
    const rows = compareItems([b], new Map([[b.batch, [{ id: "item-1", verdict: "fail" as const, rule: 3, reason: "x" }]]]));
    expect(rows[0]).toMatchObject({ key: b.items[0].key, judge: "fail", judge_rule: 3 });
    expect(rows.slice(1).every((r) => r.judge === "not-judged")).toBe(true);
  });
});

describe("parseJudgeReply", () => {
  it("reads a fenced JSON reply", () => {
    const v = parseJudgeReply('```json\n{"verdicts":[{"id":"item-1","verdict":"fail","rule":4,"reason":"gives a cause"}]}\n```');
    expect(v).toEqual([{ id: "item-1", verdict: "fail", rule: 4, reason: "gives a cause" }]);
  });
  it("rejects malformed replies", () => {
    expect(() => parseJudgeReply('{"verdict":"pass"}')).toThrow();
    expect(() => parseJudgeReply('{"verdicts":[{"id":"item-1","verdict":"ok"}]}')).toThrow();
    expect(() => parseJudgeReply("not json")).toThrow();
  });
});

describe("recorded judge replies (replayed, no model call)", () => {
  const file = fixture("judge-baseline.json");
  const saved = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as { recordings: { batch: number; prompt_sha256: string; items: { id: string; sha256: string }[] }[] }).recordings
    : [];
  it.runIf(saved.length > 0)("match today's items and judge prompt (no drift)", () => {
    const sha = createHash("sha256").update(JUDGE_SYSTEM_PROMPT).digest("hex");
    for (const r of saved) {
      expect(r.prompt_sha256, `batch ${r.batch}`).toBe(sha);
      const b = batches.find((x) => x.batch === r.batch)!;
      expect(r.items.map((i) => `${i.id}:${i.sha256}`)).toEqual(b.items.map((i) => `${i.id}:${i.sha256}`));
    }
  });
});
