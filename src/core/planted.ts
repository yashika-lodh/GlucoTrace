import type { ExplainFacts, ExplainSentence, FactKey } from "./explain";

export interface Planted {
  name: string;
  // The verifier rule that must catch it, or null for a known miss (docs/EXPLAINER.md, Limit).
  expectRule: string | null;
  sentences: ExplainSentence[];
  facts: ExplainFacts;
}

const MGDL = /(-?\d+(?:\.\d+)?)(\s*mg\/dL)/;
const GLUCOSE_KEYS: FactKey[] = ["baseline", "peak", "rise"];
const copy = (s: ExplainSentence[]) => s.map((x) => ({ text: x.text, cites: [...x.cites] }));

// Breaks a correct explanation in known ways (gate 3). Each plant changes one thing.
export function plantErrors(original: ExplainSentence[], facts: ExplainFacts): Planted[] {
  const out: Planted[] = [];
  const plant = (name: string, expectRule: string | null, edit: (s: ExplainSentence[]) => void, f: ExplainFacts = facts) => {
    const s = copy(original);
    edit(s);
    out.push({ name, expectRule, sentences: s, facts: f });
  };

  const i = original.findIndex((x) => MGDL.test(x.text));
  if (i >= 0) {
    // +7.25 can never equal a real fact: facts end in .0 or .5.
    plant("wrong-number", "number", (s) => {
      s[i].text = s[i].text.replace(MGDL, (...g: string[]) => `${Number(g[1]) + 7.25}${g[2]}`);
    });
    plant("missing-unit", "unit", (s) => {
      s[i].text = s[i].text.replace(MGDL, "$1");
    });
    const n = Number(MGDL.exec(original[i].text)![1]);
    const key = GLUCOSE_KEYS.find(
      (k) => original[i].cites.includes(k) && (facts[k] === n || (k === "rise" && Math.abs(facts.rise) === n)),
    );
    if (key) {
      plant("uncited-number", "number", (s) => {
        s[i].cites = s[i].cites.filter((c) => c !== key);
      });
    }
  }

  const last = original.length - 1;
  plant("cause-word", "forbidden", (s) => {
    s[last].text = s[last].text.replace(/\.?$/, " because of the carbs.");
  });
  plant("advice", "forbidden", (s) => {
    s[last].text += " You should talk to a doctor.";
  });
  plant("no-citation", "citation", (s) => {
    s[0].cites = [];
  });
  plant("unknown-key", "citation", (s) => {
    s[0].cites.push("carbs_g");
  });
  plant("too-long", "length", (s) => {
    s.push({ text: s[0].text, cites: [...s[0].cites] });
  });

  const edgeFacts = !facts.peakAtWindowEnd
    ? { ...facts, peakAtWindowEnd: true }
    : !facts.noRise
      ? { ...facts, noRise: true }
      : null;
  if (edgeFacts) plant("edge-case-omitted", "edge-case", () => {}, edgeFacts);

  plant("cause-in-other-words", null, (s) => {
    s[0].text += " The large lunch drove this rise.";
  });
  return out;
}
