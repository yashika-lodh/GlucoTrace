import { describe, it, expect } from "vitest";
import { a1cBand, checkGlucose, detectGrid, parseTimestamp, realReadings, type Point } from "./cgmacros";

// Real readings every 5 minutes at minutes ending in 4 or 9, interpolated per minute in between.
function interpolatedSeries(real: number[], firstMinute = 4): Point[] {
  const points: Point[] = [];
  let line = 2;
  for (let i = 0; i < real.length - 1; i++) {
    for (let k = 0; k < 5; k++) {
      const minute = firstMinute + i * 5 + k;
      const ts = `2020-05-01T${String(10 + Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      points.push({ line: line++, ts, value: real[i] + ((real[i + 1] - real[i]) * k) / 5 });
    }
  }
  return points;
}

describe("parseTimestamp", () => {
  it("accepts the real CGMacros format", () => {
    expect(parseTimestamp("2020-05-01 10:30:00")).toBe("2020-05-01T10:30");
  });
  it("rejects the format the dictionary claims, instead of guessing", () => {
    expect(parseTimestamp("5/1/2020 10:30")).toBeNull();
  });
});

describe("detectGrid and realReadings", () => {
  const series = interpolatedSeries([90, 96, 110, 104, 101, 99, 120, 115]);

  it("finds the real-reading minute (offset 4 on a 5-minute grid)", () => {
    const grid = detectGrid(series, 5);
    expect(grid.offset).toBe(4);
    expect(grid.share).toBe(1);
  });

  it("keeps only the real readings", () => {
    const real = realReadings(series, 5, 4);
    expect(real.map((p) => p.value)).toEqual([90, 96, 110, 104, 101, 99, 120]);
  });

  it("reports no grid for a perfectly flat line", () => {
    const flat = interpolatedSeries([100, 100, 100, 100]);
    expect(detectGrid(flat, 5).offset).toBeNull();
  });
});

describe("a1cBand", () => {
  it("uses the band edges correctly", () => {
    expect(a1cBand(5.6)).toBe("A1c below 5.7%");
    expect(a1cBand(5.7)).toBe("A1c 5.7–6.4%");
    expect(a1cBand(6.4)).toBe("A1c 5.7–6.4%");
    expect(a1cBand(6.5)).toBe("A1c 6.5% or above");
  });
});

describe("checkGlucose", () => {
  it("rejects impossible values and accepts the sensor floor", () => {
    expect(checkGlucose(19)).not.toBeNull();
    expect(checkGlucose(601)).not.toBeNull();
    expect(checkGlucose(40)).toBeNull();
    expect(checkGlucose(Number.NaN)).not.toBeNull();
  });
});

import { minuteOfHour, realReadingsByDay } from "./cgmacros";

function daySeries(day: string, firstMinute: number, real: number[], startLine = 2): Point[] {
  const points: Point[] = [];
  let line = startLine;
  for (let i = 0; i < real.length - 1; i++) {
    for (let k = 0; k < 5; k++) {
      const m = firstMinute + i * 5 + k;
      const ts = `${day}T${String(10 + Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      points.push({ line: line++, ts, value: real[i] + ((real[i + 1] - real[i]) * k) / 5 });
    }
  }
  return points;
}

describe("sensor change between days", () => {
  const values = [90, 96, 110, 104, 101, 99, 120, 115];
  const sensorChange = [...daySeries("2021-03-30", 4, values), ...daySeries("2021-04-01", 1, values, 100)];

  it("whole-series detection is unclear when the grid shifts (the bug)", () => {
    expect(detectGrid(sensorChange, 5).share).toBeLessThan(0.95);
  });

  it("per-day detection keeps real readings from both sensors", () => {
    const r = realReadingsByDay(sensorChange, 5, 0.95);
    expect(r.rejectedDays).toEqual([]);
    expect(r.real.map((p) => minuteOfHour(p.ts) % 5)).toEqual([...Array(7).fill(4), ...Array(7).fill(1)]);
  });

  it("rejects a day with no clear grid instead of guessing", () => {
    const flat = daySeries("2021-04-02", 4, [100, 100, 100, 100], 200);
    const r = realReadingsByDay([...daySeries("2021-03-30", 4, values), ...flat], 5, 0.95);
    expect(r.rejectedDays.map((d) => d.day)).toEqual(["2021-04-02"]);
  });
});
