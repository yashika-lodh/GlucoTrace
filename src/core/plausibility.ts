import type { ExplainFacts } from "./explain";
import { METRIC_RULES } from "./metrics";

// Gate 5 bounds: values outside these could not be a real CGM meal response (my decisions).
export const PLAUSIBLE = { minGlucose: 40, maxGlucose: 400, maxRise: 250 } as const;

export function plausibilityIssues(f: ExplainFacts): string[] {
  const out: string[] = [];
  const { minGlucose: lo, maxGlucose: hi, maxRise } = PLAUSIBLE;
  if (f.baseline < lo || f.baseline > hi) out.push(`baseline ${f.baseline} mg/dL outside ${lo}-${hi}`);
  if (f.peak < lo || f.peak > hi) out.push(`peak ${f.peak} mg/dL outside ${lo}-${hi}`);
  if (Math.abs(f.peak - f.baseline - f.rise) > 1e-9) out.push(`rise ${f.rise} is not peak minus baseline`);
  if (f.rise > maxRise) out.push(`rise ${f.rise} mg/dL above ${maxRise}`);
  if (f.timeToPeakMin <= 0 || f.timeToPeakMin > METRIC_RULES.peakWindowMin) {
    out.push(`time to peak ${f.timeToPeakMin} min outside the peak window`);
  }
  if (f.settleStatus === "settled") {
    if (f.settleMin === null) out.push("settled but no settle time");
    else if (f.settleMin <= f.timeToPeakMin) out.push(`settled at ${f.settleMin} min, not after the peak`);
    else if (f.settleMin > METRIC_RULES.settleWindowMin) out.push(`settled at ${f.settleMin} min, after the window`);
  } else if (f.settleMin !== null) {
    out.push("did not settle but has a settle time");
  }
  return out;
}
