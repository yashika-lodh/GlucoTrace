import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compareHandCheck, parseHandcheckCsv, type HandCheck, type HandCheckMeal } from "./handcheck";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const hand = JSON.parse(read("eval/hand_checks.json")) as HandCheck[];
const meals = JSON.parse(read("eval/handcheck/meals.json")) as HandCheckMeal[];

describe("gate 1: hand-checked meals", () => {
  it("has 10 hand-checked meals, all labeled as my input", () => {
    expect(hand).toHaveLength(10);
    for (const h of hand) expect(h.source).toBe("your-input");
  });

  for (const h of hand) {
    it(`meal ${h.meal_id}: code matches my hand calculation`, () => {
      const meal = meals.find((m) => m.meal_id === h.meal_id);
      expect(meal).toBeDefined();
      const readings = parseHandcheckCsv(read(`eval/handcheck/meal-${h.meal_id}.csv`));
      expect(compareHandCheck(h, meal!, readings).diffs).toEqual([]);
    });
  }
});
