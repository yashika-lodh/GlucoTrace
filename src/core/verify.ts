import { FACT_KEYS, type ExplainFacts, type ExplainSentence, type FactKey } from "./explain";

export type Severity = "fail" | "warn";
export interface VerifyIssue {
  where: string;
  severity: Severity;
  rule: string;
  message: string;
}
export interface VerifyResult {
  pass: boolean;
  issues: VerifyIssue[];
}

// Facts that are numbers, and the unit each must be written with (docs/EXPLAINER.md rule 3).
const NUMERIC: Partial<Record<FactKey, "mg/dL" | "minutes">> = {
  baseline: "mg/dL", peak: "mg/dL", rise: "mg/dL", timeToPeakMin: "minutes", settleMin: "minutes",
};

// Rule 4: no causes, advice or diagnoses. Matched at the start of a word, any case.
export const FORBIDDEN = [
  "because", "due to", "cause", "diabet", "insulin", "carb", "food", "exercise",
  "healthy", "risk", "should", "recommend", "advice", "doctor", "normal", "dangerous",
];

const NUM_RE = /(-?\d+(?:\.\d+)?)\s*(mg\/dL|minutes?)?/g;
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const isKey = (c: string): c is FactKey => (FACT_KEYS as string[]).includes(c);

// A negative rise may be written without its sign ("fell 13.5 mg/dL").
function matches(key: FactKey, n: number, f: ExplainFacts): boolean {
  const v = f[key];
  if (typeof v !== "number") return false;
  return same(v, n) || (key === "rise" && same(Math.abs(v), n));
}

export function verifyExplanation(sentences: ExplainSentence[], f: ExplainFacts): VerifyResult {
  const issues: VerifyIssue[] = [];
  const add = (where: string, severity: Severity, rule: string, message: string) =>
    issues.push({ where, severity, rule, message });

  if (sentences.length < 2 || sentences.length > 3) {
    add("explanation", "fail", "length", `${sentences.length} sentences; the rule is 2 or 3`);
  }

  sentences.forEach((s, i) => {
    const where = `sentence ${i + 1}`;
    if (s.cites.length === 0) add(where, "fail", "citation", "no citation");
    for (const c of s.cites) if (!isKey(c)) add(where, "fail", "citation", `unknown fact key "${c}"`);
    const cites = s.cites.filter(isKey);

    const used = new Set<FactKey>();
    for (const m of s.text.matchAll(NUM_RE)) {
      const n = Number(m[1]);
      const cited = cites.find((k) => NUMERIC[k] && matches(k, n, f));
      if (!cited) {
        const uncited = FACT_KEYS.find((k) => NUMERIC[k] && matches(k, n, f));
        add(where, "fail", "number",
          uncited ? `${m[1]} is ${uncited}, but ${uncited} is not cited` : `${m[1]} matches no computed fact`);
        continue;
      }
      used.add(cited);
      const unit = m[2]?.startsWith("minute") ? "minutes" : m[2];
      if (unit !== NUMERIC[cited]) add(where, "fail", "unit", `${m[1]} (${cited}) must be followed by "${NUMERIC[cited]}"`);
    }

    for (const k of cites) {
      if (NUMERIC[k] && f[k] !== null && !used.has(k)) add(where, "warn", "extra-citation", `cites ${k} but does not state it`);
      if (f[k] === false) add(where, "warn", "extra-citation", `cites ${k}, which is false`);
    }

    for (const w of FORBIDDEN) {
      if (new RegExp(`\\b${w}`, "i").test(s.text)) add(where, "fail", "forbidden", `contains "${w}"`);
    }
  });

  // Rule 5: edge cases from the hand-check.
  const all = sentences.map((s) => s.text).join(" ");
  if (f.noRise && !/no rise/i.test(all)) {
    add("explanation", "fail", "edge-case", 'noRise is true but it never says "no rise"');
  }
  if (f.peakAtWindowEnd && !/still[^.]*rising/i.test(all)) {
    add("explanation", "fail", "edge-case", "peak is at the window end but it never says glucose may still have been rising");
  }
  if (f.settleStatus === "did_not_settle" && !/did not (return|settle)|never (returned|settled)/i.test(all)) {
    add("explanation", "fail", "edge-case", "did_not_settle but it never says glucose did not return near baseline");
  }

  return { pass: !issues.some((x) => x.severity === "fail"), issues };
}
