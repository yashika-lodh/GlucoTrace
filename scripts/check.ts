import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";
import { checkPaths, findKeyReferences, findSecrets, findUnsourcedNumbers, type Finding } from "./lib/ethics";

const run = startRun("check");
const gitList = (cmd: string) =>
  execSync(cmd, { cwd: ROOT }).toString().split("\0").filter(Boolean);

// (a) Privacy: forbidden paths, ignored files that are still tracked, secret patterns.
const tracked = gitList("git ls-files -z");
const privacy: Finding[] = [
  ...checkPaths(tracked),
  ...gitList("git ls-files -ci --exclude-standard -z").map((file) => ({
    check: "privacy" as const,
    file,
    reason: "tracked but matches .gitignore",
  })),
];
const noKey: Finding[] = [];
let scanned = 0;

for (const file of tracked) {
  const full = path.join(ROOT, file);
  if (!existsSync(full) || statSync(full).size > 2_000_000) continue;
  const buf = readFileSync(full);
  if (buf.includes(0)) continue; // binary file
  const text = buf.toString("utf8");
  scanned++;
  privacy.push(...findSecrets(file, text));
  // (b) No-key rule: code under src/ or scripts/ never names the key variable.
  noKey.push(...findKeyReferences(file, text));
}

// (c) Honesty: every number in output/ and reports/ JSON carries a source.
const honesty: Finding[] = [];
let jsonChecked = 0;
for (const dir of ["output", "reports"]) {
  const abs = path.join(ROOT, dir);
  if (!existsSync(abs)) continue;
  for (const rel of readdirSync(abs, { recursive: true, encoding: "utf8" })) {
    if (!rel.endsWith(".json")) continue;
    const file = path.join(dir, rel);
    jsonChecked++;
    try {
      honesty.push(...findUnsourcedNumbers(file, JSON.parse(readFileSync(path.join(ROOT, file), "utf8"))));
    } catch {
      honesty.push({ check: "honesty", file, reason: "not valid JSON" });
    }
  }
}

const groups: [string, Finding[]][] = [["privacy", privacy], ["no-key", noKey], ["honesty", honesty]];
for (const [name, findings] of groups) {
  console.log(`${findings.length ? "FAIL" : "PASS"} ${name}`);
  for (const f of findings) console.log(`  - ${f.file}: ${f.reason}`);
}

const all = [...privacy, ...noKey, ...honesty];
const { status, reportPath } = finishRun(run, {
  status: "ok",
  counts: {
    tracked_files: tracked.length,
    text_files_scanned: scanned,
    json_files_checked: jsonChecked,
    findings: all.length,
  },
  gates: groups.map(([name, findings]) => ({
    name,
    pass: findings.length === 0,
    detail: findings.length ? `${findings.length} finding(s)` : undefined,
  })),
  notes: all.map((f) => `${f.check}: ${f.file} — ${f.reason}`),
});

console.log(`check: ${status} — report ${reportPath}`);
process.exit(status === "ok" ? 0 : 1);
