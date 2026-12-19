import Database from "better-sqlite3";
import { SCHEMA } from "./schema";

export type Db = Database.Database;

export function openDb(file = ":memory:"): Db {
  const db = new Database(file);
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}
