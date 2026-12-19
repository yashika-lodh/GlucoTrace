// source_line is the line in the CSV file: the header is line 1, the first data row is line 2.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  a1c_pct REAL,
  a1c_band TEXT,
  source_file TEXT NOT NULL,
  source_line INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS readings (
  id INTEGER PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES participants(id),
  ts TEXT NOT NULL,
  glucose_mg_dl REAL NOT NULL,
  device TEXT NOT NULL,
  source_file TEXT NOT NULL,
  source_line INTEGER NOT NULL,
  UNIQUE (participant_id, device, ts)
);
CREATE TABLE IF NOT EXISTS meals (
  id INTEGER PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES participants(id),
  ts TEXT NOT NULL,
  meal_type TEXT NOT NULL,
  calories_kcal REAL,
  carbs_g REAL,
  protein_g REAL,
  fat_g REAL,
  fiber_g REAL,
  amount_consumed_pct REAL,
  source_file TEXT NOT NULL,
  source_line INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rejects (
  id INTEGER PRIMARY KEY,
  participant_id TEXT,
  source_file TEXT NOT NULL,
  source_line INTEGER,
  field TEXT,
  value TEXT,
  reason TEXT NOT NULL
);
`;

export const METRICS_SCHEMA = `
CREATE TABLE IF NOT EXISTS metrics (
  meal_id INTEGER PRIMARY KEY REFERENCES meals(id),
  status TEXT NOT NULL,
  skip_reason TEXT,
  baseline_mg_dl REAL,
  peak_mg_dl REAL,
  time_to_peak_min REAL,
  rise_mg_dl REAL,
  no_rise INTEGER,
  settle_status TEXT,
  settle_min REAL,
  settle_reason TEXT,
  baseline_reading_ids TEXT,
  peak_reading_id INTEGER,
  settle_reading_id INTEGER
);
`;
