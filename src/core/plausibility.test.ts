import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db";
import type { ExplainFacts } from "./explain";
import { explainableMeals } from "./explainable";
import { loadFixture, type Fixture } from "./fixtures";
import { plausibilityIssues } from "./plausibility";

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/fixtures/cgmacros-fixture.json");
const ok: ExplainFacts = {
  baseline: 97, peak: 153, timeToPeakMin: 55, rise: 56, noRise: false,
  settleStatus: "settled", settleMin: 100, peakAtWindowEnd: false,
};

describe("gate 5: plausibility", () => {
  it("finds no issues in any computed fixture meal", () => {
    const db = openDb();
    loadFixture(db, JSON.parse(readFileSync(FIXTURE, "utf8")) as Fixture);
    for (const m of explainableMeals(db)) expect(plausibilityIssues(m.facts), m.key).toEqual([]);
  });
  it("passes a normal meal", () => {
    expect(plausibilityIssues(ok)).toEqual([]);
  });
  it("flags glucose out of range", () => {
    expect(plausibilityIssues({ ...ok, peak: 500, rise: 403 })).not.toEqual([]);
  });
  it("flags a rise that is not peak minus baseline", () => {
    expect(plausibilityIssues({ ...ok, rise: 60 })).not.toEqual([]);
  });
  it("flags settling before the peak", () => {
    expect(plausibilityIssues({ ...ok, settleMin: 40 })).not.toEqual([]);
  });
  it("flags a settle time on a meal that did not settle", () => {
    expect(plausibilityIssues({ ...ok, settleStatus: "did_not_settle" })).not.toEqual([]);
  });
});
