import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExplainFacts, ExplainSentence } from "./explain";
import { plantErrors } from "./planted";
import { verifyExplanation } from "./verify";

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/fixtures/explanations.json");
const { recordings } = JSON.parse(readFileSync(FILE, "utf8")) as {
  recordings: { key: string; facts: ExplainFacts; sentences: ExplainSentence[] }[];
};

describe("gate 3: planted errors", () => {
  for (const r of recordings) {
    it(`${r.key}: the original passes`, () => {
      expect(verifyExplanation(r.sentences, r.facts).pass).toBe(true);
    });
    for (const p of plantErrors(r.sentences, r.facts)) {
      const result = verifyExplanation(p.sentences, p.facts);
      const failRules = result.issues.filter((x) => x.severity === "fail").map((x) => x.rule);
      if (p.expectRule) {
        it(`${r.key}: catches ${p.name}`, () => {
          expect(result.pass).toBe(false);
          expect(failRules).toContain(p.expectRule);
        });
      } else {
        it(`${r.key}: known miss ${p.name} (why gate 4 is a human review)`, () => {
          expect(result.pass).toBe(true);
        });
      }
    }
  }
});
