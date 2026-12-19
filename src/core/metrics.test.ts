import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db";
import { loadFixture, type Fixture } from "./fixtures";
import { computeMealMetrics, median, SETTLE_REASONS, SKIP_REASONS, type MealRef, type Reading } from "./metrics";

const MEAL: MealRef = { id: 1, ts: "2020-05-01T12:00" };
const tsAt = (m: number) => new Date(Date.UTC(2020, 4, 1, 12, 0) + m * 60000).toISOString().slice(0, 16);

// A reading every 5 minutes from 30 min before to 180 min after the meal; f returns null to leave a gap.
function series(f: (m: number) => number | null): Reading[] {
  const out: Reading[] = [];
  for (let m = -30; m <= 180; m += 5) {
    const g = f(m);
    if (g !== null) out.push({ id: out.length + 1, ts: tsAt(m), glucose: g });
  }
  return out;
}

// Flat 100 before the meal, up to 150 at 45 min, down to 105 at 100 min, then flat.
const spike = (m: number) => (m <= 0 ? 100 : m <= 45 ? 100 + (50 * m) / 45 : m <= 100 ? 150 - (45 * (m - 45)) / 55 : 105);

describe("median", () => {
  it("handles odd and even counts", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe("computeMealMetrics", () => {
  it("spike: baseline, peak, time to peak, rise and settle", () => {
    const r = computeMealMetrics(MEAL, [MEAL], series(spike));
    expect(r.status).toBe("computed");
    if (r.status !== "computed") return;
    expect(r.baseline).toBe(100);
    expect(r.baselineIds).toHaveLength(6);
    expect(r.peak).toBe(150);
    expect(r.timeToPeakMin).toBe(45);
    expect(r.rise).toBe(50);
    expect(r.noRise).toBe(false);
    expect(r.settle).toMatchObject({ status: "settled", minutes: 95 });
  });

  it("flat: zero rise is flagged, not hidden", () => {
    const r = computeMealMetrics(MEAL, [MEAL], series(() => 100));
    expect(r).toMatchObject({ status: "computed", rise: 0, noRise: true, timeToPeakMin: 5 });
  });

  it("stays high: did not settle within 3 hours", () => {
    const r = computeMealMetrics(MEAL, [MEAL], series((m) => (m <= 0 ? 100 : 160)));
    expect(r).toMatchObject({ status: "computed", settle: { status: "did_not_settle", reason: SETTLE_REASONS.timeout } });
  });

  it("next meal before settling: did not settle, with that reason", () => {
    const next = { id: 2, ts: tsAt(150) };
    const r = computeMealMetrics(MEAL, [MEAL, next], series((m) => (m <= 0 ? 100 : 160)));
    expect(r).toMatchObject({ settle: { status: "did_not_settle", reason: SETTLE_REASONS.nextMeal } });
  });

  it("skips a meal with another meal within 2 hours after", () => {
    const r = computeMealMetrics(MEAL, [MEAL, { id: 2, ts: tsAt(90) }], series(spike));
    expect(r).toEqual({ status: "skipped", skip: "overlap", reason: SKIP_REASONS.overlap });
  });

  it("skips a meal with another meal within 2 hours before", () => {
    const r = computeMealMetrics(MEAL, [MEAL, { id: 2, ts: tsAt(-60) }], series(spike));
    expect(r).toMatchObject({ status: "skipped", skip: "overlap" });
  });

  it("skips a meal with fewer than 4 baseline readings", () => {
    const r = computeMealMetrics(MEAL, [MEAL], series((m) => (m < -15 ? null : spike(m))));
    expect(r).toMatchObject({ status: "skipped", skip: "baseline" });
  });

  it("skips a meal with a gap after it", () => {
    const r = computeMealMetrics(MEAL, [MEAL], series((m) => (m > 30 && m <= 90 ? null : spike(m))));
    expect(r).toMatchObject({ status: "skipped", skip: "gap" });
  });
});

describe("metrics on the real fixture", () => {
  const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/fixtures/cgmacros-fixture.json");
  const db = openDb();
  loadFixture(db, JSON.parse(readFileSync(FIXTURE, "utf8")) as Fixture);

  it("gives every meal metrics or a known skip reason, citing readings that exist", () => {
    const ids = (db.prepare("SELECT id FROM participants").all() as { id: string }[]).map((p) => p.id);
    for (const pid of ids) {
      const readings = db.prepare("SELECT id, ts, glucose_mg_dl AS glucose FROM readings WHERE participant_id = ? ORDER BY ts").all(pid) as Reading[];
      const meals = db.prepare("SELECT id, ts FROM meals WHERE participant_id = ? ORDER BY ts").all(pid) as MealRef[];
      const readingIds = new Set(readings.map((r) => r.id));
      for (const meal of meals) {
        const r = computeMealMetrics(meal, meals, readings);
        if (r.status === "skipped") {
          expect(Object.values(SKIP_REASONS)).toContain(r.reason);
        } else {
          for (const id of [...r.baselineIds, r.peakId]) expect(readingIds.has(id)).toBe(true);
        }
      }
    }
  });
});
