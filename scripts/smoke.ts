import { existsSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/paths";
import { finishRun, startRun } from "./lib/runlog";

const required = ["docs/AGENTS.md", "CLAUDE.md", "FRICTIONAL.md", "RUN_LOG.md"];
const run = startRun("smoke", { inputs: required });
const missing = required.filter((f) => !existsSync(path.join(ROOT, f)));

const { status, reportPath } = finishRun(run, {
  status: "ok",
  counts: { required_files: required.length, missing: missing.length },
  gates: [
    {
      name: "required-files-present",
      pass: missing.length === 0,
      detail: missing.length ? `missing: ${missing.join(", ")}` : undefined,
    },
  ],
});

console.log(`smoke: ${status} — report ${reportPath}`);
process.exit(status === "ok" ? 0 : 1);
