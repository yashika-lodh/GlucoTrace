import type { Db } from "./db";

export interface FixtureParticipant {
  id: string; a1c_pct: number | null; a1c_band: string | null; source_file: string; source_line: number;
}
export interface FixtureReading {
  participant_id: string; ts: string; glucose_mg_dl: number; device: string; source_file: string; source_line: number;
}
export interface FixtureMeal {
  participant_id: string; ts: string; meal_type: string;
  calories_kcal: number | null; carbs_g: number | null; protein_g: number | null;
  fat_g: number | null; fiber_g: number | null; amount_consumed_pct: number | null;
  source_file: string; source_line: number;
}
export interface Fixture {
  participants: FixtureParticipant[];
  readings: FixtureReading[];
  meals: FixtureMeal[];
}

export function loadFixture(db: Db, f: Fixture) {
  const insP = db.prepare(
    "INSERT INTO participants (id, a1c_pct, a1c_band, source_file, source_line) VALUES (@id, @a1c_pct, @a1c_band, @source_file, @source_line)",
  );
  const insR = db.prepare(
    "INSERT INTO readings (participant_id, ts, glucose_mg_dl, device, source_file, source_line) VALUES (@participant_id, @ts, @glucose_mg_dl, @device, @source_file, @source_line)",
  );
  const insM = db.prepare(
    "INSERT INTO meals (participant_id, ts, meal_type, calories_kcal, carbs_g, protein_g, fat_g, fiber_g, amount_consumed_pct, source_file, source_line) VALUES (@participant_id, @ts, @meal_type, @calories_kcal, @carbs_g, @protein_g, @fat_g, @fiber_g, @amount_consumed_pct, @source_file, @source_line)",
  );
  db.transaction(() => {
    for (const p of f.participants) insP.run(p);
    for (const r of f.readings) insR.run(r);
    for (const m of f.meals) insM.run(m);
  })();
}
