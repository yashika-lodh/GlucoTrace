import { describe, expect, it } from "vitest";
import type { ExplainFacts, ExplainSentence } from "./explain";
import { verifyExplanation, type VerifyResult } from "./verify";

const facts: ExplainFacts = {
  baseline: 97, peak: 153, timeToPeakMin: 55, rise: 56, noRise: false,
  settleStatus: "settled", settleMin: 100, peakAtWindowEnd: false,
};
const good: ExplainSentence[] = [
  { text: "Glucose started at a baseline of 97 mg/dL and rose by 56 mg/dL to a peak of 153 mg/dL.", cites: ["baseline", "rise", "peak"] },
  { text: "The peak came 55 minutes after the meal.", cites: ["timeToPeakMin"] },
  { text: "Glucose returned near baseline 100 minutes after the meal.", cites: ["settleStatus", "settleMin"] },
];
const with1 = (i: number, s: Partial<ExplainSentence>) => good.map((g, j) => (j === i ? { ...g, ...s } : g));
const fails = (r: VerifyResult) => r.issues.filter((x) => x.severity === "fail").map((x) => x.rule);

describe("verifyExplanation", () => {
  it("passes a correct explanation with no issues", () => {
    const r = verifyExplanation(good, facts);
    expect(r.pass).toBe(true);
    expect(r.issues).toEqual([]);
  });
  it("fails a wrong number", () => {
    expect(fails(verifyExplanation(with1(0, { text: good[0].text.replace("153", "163") }), facts))).toContain("number");
  });
  it("fails a number whose fact is not cited", () => {
    expect(fails(verifyExplanation(with1(0, { cites: ["baseline", "rise"] }), facts))).toContain("number");
  });
  it("fails a missing unit", () => {
    expect(fails(verifyExplanation(with1(1, { text: "The peak came 55 after the meal." }), facts))).toContain("unit");
  });
  it("fails a sentence with no citation", () => {
    expect(fails(verifyExplanation(with1(1, { cites: [] }), facts))).toContain("citation");
  });
  it("fails an unknown fact key", () => {
    expect(fails(verifyExplanation(with1(1, { cites: ["timeToPeakMin", "carbs"] }), facts))).toContain("citation");
  });
  it("fails a cause or advice word", () => {
    const r = verifyExplanation(with1(1, { text: "The peak came 55 minutes after the meal because of the carbs." }), facts);
    expect(fails(r)).toContain("forbidden");
  });
  it("fails the wrong length", () => {
    expect(fails(verifyExplanation(good.slice(0, 1), facts))).toContain("length");
  });
  it("fails when noRise is true but not said", () => {
    const f = { ...facts, rise: -13.5, noRise: true };
    const s = [good[1], { text: "Glucose fell 13.5 mg/dL.", cites: ["rise"] }];
    expect(fails(verifyExplanation(s, f))).toContain("edge-case");
  });
  it("accepts a negative rise written without its sign when no rise is said", () => {
    const f = { ...facts, rise: -13.5, noRise: true };
    const s = [good[1], { text: "There was no rise; glucose fell 13.5 mg/dL.", cites: ["rise", "noRise"] }];
    expect(verifyExplanation(s, f).pass).toBe(true);
  });
  it("fails when the peak is at the window end but still-rising is not said", () => {
    expect(fails(verifyExplanation(good, { ...facts, peakAtWindowEnd: true }))).toContain("edge-case");
  });
  it("warns, but passes, on an extra citation", () => {
    const r = verifyExplanation(with1(1, { cites: ["timeToPeakMin", "noRise"] }), facts);
    expect(r.pass).toBe(true);
    expect(r.issues.map((x) => x.rule)).toContain("extra-citation");
  });
});
