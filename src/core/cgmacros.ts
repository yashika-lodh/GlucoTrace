export interface Point {
  line: number; // line in the source CSV
  ts: string; // "YYYY-MM-DDTHH:MM"
  value: number;
}

// CGMacros timestamps look like "2020-05-01 10:30:00". Anything else is rejected, not guessed.
export function parseTimestamp(raw: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}):\d{2}$/.exec(raw.trim());
  return m ? `${m[1]}T${m[2]}` : null;
}

const toMinutes = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;
export const minuteOfHour = (ts: string) => Number(ts.slice(14, 16));

// Real readings are where the per-minute line changes slope; interpolated minutes lie on straight lines.
export function detectGrid(points: Point[], step: number) {
  const counts = new Array<number>(step).fill(0);
  let changes = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    if (toMinutes(b.ts) - toMinutes(a.ts) !== 1 || toMinutes(c.ts) - toMinutes(b.ts) !== 1) continue;
    if (Math.abs(c.value - b.value - (b.value - a.value)) > 1e-6) {
      counts[minuteOfHour(b.ts) % step]++;
      changes++;
    }
  }
  if (changes === 0) return { offset: null, share: 0, changes };
  const best = Math.max(...counts);
  return { offset: counts.indexOf(best), share: best / changes, changes };
}

export function realReadings(points: Point[], step: number, offset: number): Point[] {
  return points.filter((p) => minuteOfHour(p.ts) % step === offset);
}

// Bands use the common A1c cutoffs (an external standard, not part of CGMacros). Not a diagnosis.
export function a1cBand(a1cPct: number): string {
  if (a1cPct < 5.7) return "A1c below 5.7%";
  if (a1cPct < 6.5) return "A1c 5.7–6.4%";
  return "A1c 6.5% or above";
}

export const GLUCOSE_MIN = 20;
export const GLUCOSE_MAX = 600;

export function checkGlucose(value: number): string | null {
  if (!Number.isFinite(value)) return "not a number";
  if (value < GLUCOSE_MIN || value > GLUCOSE_MAX) return `outside plausible range ${GLUCOSE_MIN}–${GLUCOSE_MAX} mg/dL`;
  return null;
}

export interface RejectedDay {
  day: string;
  share: number;
  rows: number;
  firstLine: number;
}

// A new Dexcom sensor starts its own 5-minute clock, so the grid can shift between days.
// Detect it per day; a day without a clear grid is rejected, not guessed.
export function realReadingsByDay(points: Point[], step: number, minShare: number) {
  const byDay = new Map<string, Point[]>();
  for (const p of points) {
    const day = p.ts.slice(0, 10);
    const list = byDay.get(day) ?? [];
    list.push(p);
    byDay.set(day, list);
  }
  const real: Point[] = [];
  const rejectedDays: RejectedDay[] = [];
  let interpolated = 0;
  for (const [day, dayPoints] of byDay) {
    const grid = detectGrid(dayPoints, step);
    if (grid.offset === null || grid.share < minShare) {
      rejectedDays.push({ day, share: grid.share, rows: dayPoints.length, firstLine: dayPoints[0].line });
      continue;
    }
    const onGrid = realReadings(dayPoints, step, grid.offset);
    real.push(...onGrid);
    interpolated += dayPoints.length - onGrid.length;
  }
  return { real, rejectedDays, interpolated };
}
