export interface Finding {
  check: "privacy" | "no-key" | "honesty";
  file: string;
  reason: string;
}

// Built from parts so this file never contains the literal name it searches for.
const KEY_NAME = ["ANTHROPIC", "API", "KEY"].join("_");

const FORBIDDEN_PATHS = [
  { re: /(^|\/)\.env(\..+)?$/, reason: "env file" },
  { re: /\.sqlite$/, reason: "database file" },
  { re: /^data\/raw\//, reason: "raw dataset (data/raw is private)" },
];

const SECRET_PATTERNS = [
  { re: /sk-ant-[A-Za-z0-9_-]{8,}/, reason: "Anthropic key pattern" },
  { re: /\bsk-[A-Za-z0-9]{20,}/, reason: "API key pattern (sk-...)" },
  { re: /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@/, reason: "database URL with a password" },
  { re: /api[_-]?key\s*[:=]\s*["']?[A-Za-z0-9_-]{16,}/i, reason: "api_key assignment" },
];

export function checkPaths(files: string[]): Finding[] {
  const out: Finding[] = [];
  for (const file of files) {
    if (file.endsWith(".env.example")) continue;
    for (const { re, reason } of FORBIDDEN_PATHS) {
      if (re.test(file)) out.push({ check: "privacy", file, reason });
    }
  }
  return out;
}

export function findSecrets(file: string, text: string): Finding[] {
  const out: Finding[] = [];
  text.split("\n").forEach((line, i) => {
    for (const { re, reason } of SECRET_PATTERNS) {
      if (re.test(line)) out.push({ check: "privacy", file, reason: `${reason} (line ${i + 1})` });
    }
  });
  return out;
}

export function findKeyReferences(file: string, text: string): Finding[] {
  if (!/^(src|scripts)\//.test(file)) return [];
  const out: Finding[] = [];
  text.split("\n").forEach((line, i) => {
    if (line.includes(KEY_NAME)) {
      out.push({ check: "no-key", file, reason: `code references the API key variable (line ${i + 1})` });
    }
  });
  return out;
}

export function findUnsourcedNumbers(file: string, data: unknown): Finding[] {
  const out: Finding[] = [];
  const walk = (node: unknown, at: string) => {
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${at}[${i}]`));
    } else if (node !== null && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      const numberKeys = Object.keys(obj).filter((k) => typeof obj[k] === "number");
      if (numberKeys.length > 0 && !("source" in obj)) {
        out.push({
          check: "honesty",
          file,
          reason: `${at || "(top level)"}: number field(s) ${numberKeys.join(", ")} without "source"`,
        });
      }
      for (const [k, v] of Object.entries(obj)) walk(v, at ? `${at}.${k}` : k);
    }
  };
  walk(data, "");
  return out;
}
