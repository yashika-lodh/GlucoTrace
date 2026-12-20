import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db";
import { EXPLAINER_SYSTEM_PROMPT, FACT_KEYS, type ExplainFacts } from "./explain";
import { explainableMeals } from "./explainable";
import { loadFixture, type Fixture } from "./fixtures";

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(path.resolve(dir, "../../data/fixtures", p), "utf8"));
const recordings = (read("explanations.json") as {
  recordings: { key: string; facts: ExplainFacts; prompt_sha256: string; sentences: unknown[] | null }[];
}).recordings;

const db = openDb();
loadFixture(db, read("cgmacros-fixture.json") as Fixture);
const current = new Map(explainableMeals(db).map((m) => [m.key, m.facts]));

describe("recorded explanations (replayed, no model call)", () => {
  it("exist", () => {
    expect(recordings.length).toBeGreaterThan(0);
  });
  it("match today's computed facts (no drift)", () => {
    for (const r of recordings) {
      const f = current.get(r.key);
      expect(f, r.key).toBeDefined();
      for (const k of FACT_KEYS) expect(r.facts[k], `${r.key} ${k}`).toEqual(f![k]);
    }
  });
  it("were recorded with the current system prompt", () => {
    const sha = createHash("sha256").update(EXPLAINER_SYSTEM_PROMPT).digest("hex");
    for (const r of recordings) expect(r.prompt_sha256, r.key).toBe(sha);
  });
  it("all parsed", () => {
    for (const r of recordings) expect(r.sentences, r.key).not.toBeNull();
  });
});
