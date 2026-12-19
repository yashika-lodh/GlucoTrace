import { describe, it, expect } from "vitest";
import { openDb } from "./db";

describe("database", () => {
  it("creates all tables", () => {
    const db = openDb();
    const names = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all()
      .map((r) => (r as { name: string }).name);
    expect(names).toEqual(["meals", "metrics", "participants", "readings", "rejects"]);
  });

  it("refuses the same reading twice", () => {
    const db = openDb();
    db.prepare("INSERT INTO participants (id, source_file, source_line) VALUES ('001', 'bio.csv', 2)").run();
    const insert = db.prepare(
      "INSERT INTO readings (participant_id, ts, glucose_mg_dl, device, source_file, source_line) VALUES ('001', '2020-05-01T10:04', 90, 'dexcom', 'x.csv', 5)",
    );
    insert.run();
    expect(() => insert.run()).toThrow();
  });

  it("refuses a reading for an unknown participant", () => {
    const db = openDb();
    expect(() =>
      db.prepare(
        "INSERT INTO readings (participant_id, ts, glucose_mg_dl, device, source_file, source_line) VALUES ('999', '2020-05-01T10:04', 90, 'dexcom', 'x.csv', 5)",
      ).run(),
    ).toThrow();
  });
});
