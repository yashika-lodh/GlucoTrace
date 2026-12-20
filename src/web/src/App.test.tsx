import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

const responses: Record<string, unknown> = {
  "/api/participants": { participants: [{ id: "CGMacros-004", a1c_pct: 5.2, a1c_band: "A1c below 5.7%", source: "record" }] },
  "/api/gates": { gates: [{ name: "planted", file: "output/planted-results.json", available: true, source: "s", planted: 99, caught: 99 }] },
  "/api/participants/CGMacros-004/timeline": {
    participant_id: "CGMacros-004",
    readings: [
      { id: 1, ts: "2023-09-12T13:00", glucose_mg_dl: 97, source: "record: file line 1" },
      { id: 2, ts: "2023-09-12T14:24", glucose_mg_dl: 153, source: "record: file line 2" },
    ],
    meals: [{ ts: "2023-09-12T13:29", meal_type: "lunch", status: "computed", skip_reason: null, has_explanation: true, source: "record: file line 3" }],
  },
  "/api/participants/CGMacros-004/meals/2023-09-12T13:29": {
    participant_id: "CGMacros-004", ts: "2023-09-12T13:29", meal_type: "lunch", meal_source: "record: file line 3", status: "computed",
    facts: { baseline: 97, peak: 153, timeToPeakMin: 55, rise: 56, noRise: false, settleStatus: "settled", settleMin: 100, peakAtWindowEnd: false, source: "s" },
    windows: { baseline_min: 30, peak_min: 120, settle_min: 180, settle_margin_mg_dl: 10, source: "s" },
    cited_reading_ids: { baseline: [1], peak: [2], settle: [], source: "s" },
    explanation: {
      model: "claude-opus-5-5", recorded_at: "x", pass: true, label: "verified", source: "s",
      sentences: [{ text: "The peak came 55 minutes after the meal.", cites: ["timeToPeakMin"], issues: [] }],
      explanation_issues: [],
    },
  },
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: url in responses, status: url in responses ? 200 : 404, json: async () => responses[url],
  })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("shows the title and the three steps", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: /GlucoTrace/ })).toBeTruthy();
    expect(screen.getByText("Code checks")).toBeTruthy();
  });
  it("opens the first explained meal, verified", async () => {
    render(<App />);
    expect(await screen.findByText(/Verified by code/)).toBeTruthy();
    expect(screen.getByText("The peak came 55 minutes after the meal.")).toBeTruthy();
  });
  it("lets a meal be chosen from the list", async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: /13:29/ }));
    expect(await screen.findByText(/Verified by code/)).toBeTruthy();
  });
  it("highlights the numbers a sentence uses when it gets focus", async () => {
    render(<App />);
    const sentence = (await screen.findByText("The peak came 55 minutes after the meal.")).closest("li")!;
    fireEvent.focus(sentence);
    expect(screen.getByRole("row", { name: /Time to peak/ }).className).toContain("lit");
    expect(screen.getByRole("row", { name: /^Baseline/ }).className).not.toContain("lit");
  });
  it("states gate results in plain language", async () => {
    render(<App />);
    expect(await screen.findByText("99 of 99 planted errors caught")).toBeTruthy();
  });
});
