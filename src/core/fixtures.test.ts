import { describe, it, expect } from "vitest";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkGlucose, minuteOfHour } from "./cgmacros";
import { openDb } from "./db";
import { loadFixture, type Fixture } from "./fixtures";

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data/fixtures/cgmacros-fixture.json");
const data = JSON.parse(readFileSync(FIXTURE, "utf8")) as Fixture;

describe("CGMacros fixture", () => {
  it("is small enough to commit (under 1 MB)", () => {
    expect(statSync(FIXTURE).size).toBeLessThan(1_000_000);
  });

  it("loads into an in-memory database", () => {
    const db = openDb();
    loadFixture(db, data);
    const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
    expect(count("participants")).toBe(2);
    expect(count("readings")).toBe(data.readings.length);
    expect(count("meals")).toBe(data.meals.length);
  });

  it("keeps provenance on every reading and meal", () => {
    for (const row of [...data.readings, ...data.meals]) {
      expect(row.source_file).toMatch(/^data\/raw\/CGMacros\/CGMacros-\d{3}\/CGMacros-\d{3}\.csv$/);
      expect(row.source_line).toBeGreaterThanOrEqual(2);
    }
  });

  it("has only real readings: one 5-minute grid per participant-day", () => {
    const grids = new Map<string, Set<number>>();
    for (const r of data.readings) {
      const key = `${r.participant_id} ${r.ts.slice(0, 10)}`;
      const set = grids.get(key) ?? new Set<number>();
      set.add(minuteOfHour(r.ts) % 5);
      grids.set(key, set);
    }
    expect(grids.size).toBe(4);
    for (const set of grids.values()) expect(set.size).toBe(1);
  });

  it("has only plausible glucose values in mg/dL", () => {
    for (const r of data.readings) expect(checkGlucose(r.glucose_mg_dl)).toBeNull();
  });
});
