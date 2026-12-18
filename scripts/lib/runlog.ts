import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./paths";

export interface Gate {
  name: string;
  pass: boolean;
  detail?: string;
}

export interface InputFile {
  path: string;
  sha256: string;
}

export interface Run {
  name: string;
  command: string;
  inputs: InputFile[];
  commit: string;
  startedAt: Date;
  root: string;
}

export interface RunResult {
  status: "ok" | "failed";
  counts?: Record<string, number>;
  gates?: Gate[];
  outputs?: string[];
  notes?: string[];
}

export interface StartOptions {
  args?: string[];
  inputs?: string[];
  root?: string;
  command?: string;
}

function hashFile(file: string): string {
  if (!existsSync(file)) return "missing";
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function gitCommit(root: string): string {
  try {
    return execSync("git rev-parse --short HEAD", {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "unknown";
  }
}

export function startRun(name: string, options: StartOptions = {}): Run {
  const root = options.root ?? ROOT;
  const args = options.args ?? process.argv.slice(2);
  const script = process.argv[1] ? path.relative(root, process.argv[1]) : name;
  return {
    name,
    command: options.command ?? ["tsx", script, ...args].join(" "),
    inputs: (options.inputs ?? []).map((p) => ({
      path: p,
      sha256: hashFile(path.resolve(root, p)),
    })),
    commit: gitCommit(root),
    startedAt: new Date(),
    root,
  };
}

export function finishRun(run: Run, result: RunResult) {
  const finishedAt = new Date();
  const stamp = finishedAt.toISOString().replace(/\.\d+Z$/, "Z");
  const reportPath = `reports/${run.name}-${finishedAt.toISOString().replace(/:/g, "-")}.md`;
  const gates = result.gates ?? [];
  const status = gates.some((g) => !g.pass) ? "failed" : result.status;

  const counts = Object.entries(result.counts ?? {});
  const outputs = result.outputs ?? [];
  const seconds = ((finishedAt.getTime() - run.startedAt.getTime()) / 1000).toFixed(1);

  const lines = [
    `## ${stamp} — ${run.name} (${status})`,
    `- Command: \`${run.command}\``,
    `- Commit: ${run.commit}`,
    `- Duration: ${seconds} s`,
    `- Inputs: ${run.inputs.length ? run.inputs.map((i) => `${i.path} (sha256 ${i.sha256})`).join("; ") : "none"}`,
    `- Counts: ${counts.length ? counts.map(([k, v]) => `${k}=${v}`).join(", ") : "none"}`,
    `- Gates: ${gates.length ? gates.map((g) => `${g.pass ? "PASS" : "FAIL"} ${g.name}${g.detail ? ` — ${g.detail}` : ""}`).join("; ") : "none"}`,
    `- Outputs: ${outputs.length ? outputs.join(", ") : "none"}`,
    `- Report: ${reportPath}`,
  ];
  for (const note of result.notes ?? []) lines.push(`- Note: ${note}`);
  const entry = lines.join("\n") + "\n";

  appendFileSync(path.join(run.root, "RUN_LOG.md"), "\n" + entry);
  mkdirSync(path.join(run.root, "reports"), { recursive: true });
  writeFileSync(path.join(run.root, reportPath), `# Run report — ${run.name}\n\n${entry}`);

  return { status, reportPath, entry };
}
