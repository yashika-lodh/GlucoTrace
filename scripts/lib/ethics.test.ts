import { describe, it, expect } from "vitest";
import { checkPaths, findKeyReferences, findSecrets, findUnsourcedNumbers } from "./ethics";

const KEY = ["ANTHROPIC", "API", "KEY"].join("_");
const fakeKey = "sk-" + "ant-" + "abcdefgh12345678";

describe("privacy: forbidden paths", () => {
  it("flags env files, databases and raw data, but not .env.example", () => {
    const files = [".env", ".env.local", "src/.env.production", ".env.example", "data/raw/a.csv", "data/work/g.sqlite", "src/core/index.ts"];
    expect(checkPaths(files).map((f) => f.file)).toEqual([".env", ".env.local", "src/.env.production", "data/raw/a.csv", "data/work/g.sqlite"]);
  });
});

describe("privacy: secret patterns", () => {
  it("flags an Anthropic-style key with its line number", () => {
    const found = findSecrets("a.ts", `const a = 1;\nconst k = "${fakeKey}";`);
    expect(found).toHaveLength(1);
    expect(found[0].reason).toContain("line 2");
  });
  it("flags a database URL that contains a password", () => {
    expect(findSecrets("a.ts", "postgres" + "ql://user:pass@host/db")).toHaveLength(1);
  });
  it("does not flag ordinary text", () => {
    expect(findSecrets("a.ts", "const task-name = 1; // postgresql://host/db")).toHaveLength(0);
  });
});

describe("no-key rule", () => {
  it("flags the key variable in code", () => {
    expect(findKeyReferences("src/api/x.ts", `process.env.${KEY}`)).toHaveLength(1);
  });
  it("allows docs to mention it", () => {
    expect(findKeyReferences("docs/AGENTS.md", `Never read ${KEY}`)).toHaveLength(0);
  });
});

describe("honesty: numbers need a source", () => {
  it("flags a number without a source", () => {
    expect(findUnsourcedNumbers("o.json", { rise: 42 })).toHaveLength(1);
  });
  it("accepts a number with a source", () => {
    expect(findUnsourcedNumbers("o.json", { rise: 42, source: "scripts/compute-metrics.ts" })).toHaveLength(0);
  });
  it("finds unsourced numbers nested in arrays", () => {
    const found = findUnsourcedNumbers("o.json", { meals: [{ rise: 42 }] });
    expect(found[0].reason).toContain("meals[0]");
  });
  it("ignores objects with no numbers", () => {
    expect(findUnsourcedNumbers("o.json", { name: "x" })).toHaveLength(0);
  });
});
