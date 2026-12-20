import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { ROOT } from "./lib/paths";

// Gate 4 helper: shows each unreviewed sentence with its facts and records my verdict.
// Saves after every answer; q stops, and running again continues where I left off.
const FILE = path.join(ROOT, "eval/review/review.json");
const rows = JSON.parse(readFileSync(FILE, "utf8")) as {
  key: string; sentence: number; text: string; cites: string[];
  facts: Record<string, unknown>; verdict: string; note: string;
}[];
const V: Record<string, string> = { a: "accurate", m: "misleading", w: "wrong" };
const rl = createInterface({ input: stdin, output: stdout });
const todo = rows.filter((r) => !r.verdict);
console.log(`${rows.length - todo.length} done, ${todo.length} to go. a = accurate, m = misleading, w = wrong, q = stop.`);

for (const r of todo) {
  const facts = Object.entries(r.facts).filter(([k]) => k !== "source").map(([k, v]) => `${k}=${v}`).join("  ");
  console.log(`\n[${rows.indexOf(r) + 1}/${rows.length}] ${r.key}, sentence ${r.sentence}`);
  console.log(`  "${r.text}"`);
  console.log(`  cites: ${r.cites.join(", ")}`);
  console.log(`  facts: ${facts}`);
  let ans = "";
  while (!["a", "m", "w", "q"].includes(ans)) ans = (await rl.question("  verdict (a/m/w, q to stop): ")).trim().toLowerCase();
  if (ans === "q") break;
  r.verdict = V[ans];
  if (ans === "a") r.note = (await rl.question("  note (optional, Enter to skip): ")).trim();
  else while (!r.note) r.note = (await rl.question("  note (why?): ")).trim();
  writeFileSync(FILE, JSON.stringify(rows, null, 2) + "\n");
}

rl.close();
const left = rows.filter((r) => !r.verdict).length;
console.log(left ? `\nStopped with ${left} left. Run pnpm review to continue.` : "\nAll sentences reviewed.");
