import { describe, it, expect, beforeEach } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { finishRun, startRun } from "./runlog";

let root: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "runlog-"));
  writeFileSync(path.join(root, "RUN_LOG.md"), "# RUN_LOG\n");
  writeFileSync(path.join(root, "input.csv"), "a,b\n1,2\n");
});

const readLog = () => readFileSync(path.join(root, "RUN_LOG.md"), "utf8");

describe("runlog", () => {
  it("appends an entry and writes a report", () => {
    const run = startRun("demo", { root, inputs: ["input.csv"], command: "tsx scripts/demo.ts --limit 5" });
    const { status, reportPath } = finishRun(run, {
      status: "ok",
      counts: { rows: 2 },
      gates: [{ name: "rows-present", pass: true }],
      outputs: ["output/demo.json"],
    });
    const hash = createHash("sha256").update("a,b\n1,2\n").digest("hex");

    expect(status).toBe("ok");
    const log = readLog();
    expect(log).toContain("demo (ok)");
    expect(log).toContain("--limit 5");
    expect(log).toContain(hash);
    expect(log).toContain("rows=2");
    expect(log).toContain("PASS rows-present");
    expect(existsSync(path.join(root, reportPath))).toBe(true);
  });

  it("marks the run failed when any gate fails", () => {
    const run = startRun("demo", { root, command: "tsx demo" });
    const { status } = finishRun(run, {
      status: "ok",
      gates: [
        { name: "a", pass: true },
        { name: "b", pass: false, detail: "3 rows rejected" },
      ],
    });
    expect(status).toBe("failed");
    expect(readLog()).toContain("FAIL b — 3 rows rejected");
  });

  it("records a missing input instead of crashing", () => {
    const run = startRun("demo", { root, inputs: ["nope.csv"], command: "tsx demo" });
    finishRun(run, { status: "ok" });
    expect(readLog()).toContain("nope.csv (sha256 missing)");
  });
});
