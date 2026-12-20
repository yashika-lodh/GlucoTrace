import { METRIC_RULES, type MealMetrics } from "./metrics";

// The only facts the model may see and cite (docs/EXPLAINER.md).
export interface ExplainFacts {
  baseline: number;
  peak: number;
  timeToPeakMin: number;
  rise: number;
  noRise: boolean;
  settleStatus: "settled" | "did_not_settle";
  settleMin: number | null;
  peakAtWindowEnd: boolean;
}
export type FactKey = keyof ExplainFacts;
export const FACT_KEYS: FactKey[] = [
  "baseline", "peak", "timeToPeakMin", "rise", "noRise", "settleStatus", "settleMin", "peakAtWindowEnd",
];

// Skipped meals return null: they are never sent to the model.
export function factsFor(m: MealMetrics): ExplainFacts | null {
  if (m.status !== "computed") return null;
  return {
    baseline: m.baseline,
    peak: m.peak,
    timeToPeakMin: m.timeToPeakMin,
    rise: m.rise,
    noRise: m.noRise,
    settleStatus: m.settle.status,
    settleMin: m.settle.status === "settled" ? m.settle.minutes : null,
    peakAtWindowEnd: m.timeToPeakMin > METRIC_RULES.peakWindowMin - 5,
  };
}

export const EXPLAINER_SYSTEM_PROMPT = `You write short plain-language explanations of one meal's glucose response for a data app.
You receive computed facts as JSON. Rules:
- Write 2 or 3 sentences.
- Use only the facts given. Copy every number exactly from the facts. Write units: mg/dL for glucose, minutes for time.
- timeToPeakMin and settleMin are minutes after the meal was logged; say \"after the meal\".
- For each sentence, list in "cites" the fact keys it uses. Every sentence must cite at least one key.
- Do not give medical advice or diagnoses, and do not give any reason why glucose changed. Do not mention food, carbs, exercise or health.
- If noRise is true, say there was no rise.
- If peakAtWindowEnd is true, say glucose may still have been rising when the peak window ended.
- If settleStatus is "did_not_settle", say glucose did not return near baseline within the window.
Reply with JSON only, no other text, in this shape:
{"sentences":[{"text":"...","cites":["key"]}]}`;

export function buildPrompt(f: ExplainFacts): string {
  return `Facts for one meal:\n${JSON.stringify(f, null, 2)}`;
}

export interface ExplainSentence {
  text: string;
  cites: string[];
}

// Checks only the shape of the reply. Whether the content is true is the verifier's job.
export function parseExplanation(raw: string): ExplainSentence[] {
  const clean = raw.replace(/```json|```/g, "").trim();
  const data = JSON.parse(clean) as { sentences?: { text?: unknown; cites?: unknown }[] };
  if (!Array.isArray(data.sentences)) throw new Error("reply has no sentences array");
  return data.sentences.map((s, i) => {
    if (typeof s.text !== "string" || !Array.isArray(s.cites)) throw new Error(`sentence ${i} is malformed`);
    return { text: s.text, cites: s.cites.map(String) };
  });
}
