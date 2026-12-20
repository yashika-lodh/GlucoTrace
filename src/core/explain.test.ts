import { describe, expect, it } from "vitest";
import { buildPrompt, factsFor, parseExplanation } from "./explain";
import type { MealMetrics } from "./metrics";

const computed: MealMetrics = {
  status: "computed", baseline: 110.5, baselineIds: [1, 2, 3, 4], peak: 180, peakId: 9,
  timeToPeakMin: 55, rise: 69.5, noRise: false, settle: { status: "settled", minutes: 130, readingId: 20 },
};

describe("factsFor", () => {
  it("never sends a skipped meal", () => {
    expect(factsFor({ status: "skipped", skip: "overlap", reason: "another meal nearby" })).toBeNull();
  });
  it("copies computed values exactly", () => {
    expect(factsFor(computed)).toMatchObject({ baseline: 110.5, peak: 180, rise: 69.5, settleStatus: "settled", settleMin: 130 });
  });
  it("flags a peak at the end of the window", () => {
    expect(factsFor({ ...computed, timeToPeakMin: 120 } as MealMetrics)?.peakAtWindowEnd).toBe(true);
    expect(factsFor(computed)?.peakAtWindowEnd).toBe(false);
  });
  it("has no settle minutes when glucose did not settle", () => {
    const m = { ...computed, settle: { status: "did_not_settle", reason: "x" } } as MealMetrics;
    expect(factsFor(m)?.settleMin).toBeNull();
  });
});

describe("buildPrompt", () => {
  it("includes every fact value", () => {
    const p = buildPrompt(factsFor(computed)!);
    for (const v of ["110.5", "180", "69.5", "130"]) expect(p).toContain(v);
  });
});

describe("parseExplanation", () => {
  const reply = '{"sentences":[{"text":"Glucose rose 69.5 mg/dL.","cites":["rise"]}]}';
  it("reads a valid reply", () => {
    expect(parseExplanation(reply)).toEqual([{ text: "Glucose rose 69.5 mg/dL.", cites: ["rise"] }]);
  });
  it("tolerates a code fence", () => {
    expect(parseExplanation("```json\n" + reply + "\n```")).toHaveLength(1);
  });
  it("rejects a reply without sentences", () => {
    expect(() => parseExplanation('{"text":"hi"}')).toThrow();
  });
});
