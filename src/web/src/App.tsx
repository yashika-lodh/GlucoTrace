import { useEffect, useState } from "react";
import {
  CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import "./App.css";

type Participant = { id: string; a1c_band: string | null };
type Reading = { id: number; ts: string; glucose_mg_dl: number; source: string };
type Meal = {
  ts: string; meal_type: string; status: "computed" | "skipped"; skip: string | null; skip_reason: string | null;
  has_explanation: boolean; response: { rise_mg_dl: number } | null;
};
type Issue = { where: string; severity: "fail" | "warn"; rule: string; message: string };
type Facts = {
  baseline: number; peak: number; timeToPeakMin: number; rise: number; noRise: boolean;
  settleStatus: string; settleMin: number | null; peakAtWindowEnd: boolean; source: string;
};
type Windows = { baseline_min: number; peak_min: number; settle_min: number; settle_margin_mg_dl: number };
type Detail = {
  participant_id: string; ts: string; meal_type: string; meal_source: string; status: "computed" | "skipped";
  skip?: string; skip_reason?: string; nearby_meals?: { ts: string; meal_type: string }[]; rule?: { overlap_min: number };
  facts?: Facts; windows?: Windows; cited_reading_ids?: { baseline: number[]; peak: number[]; settle: number[] };
  explanation: null | { model: string; pass: boolean; sentences: { text: string; cites: string[]; issues: Issue[] }[] };
};
type Gate = { name: string; file: string; available: boolean; [key: string]: unknown };

// Chart colours (SVG attributes can't read CSS variables); the same values as index.css.
const C = {
  glucose: "#1e5b74", base: "#4a7fa8", baseBand: "#e1ecf4", peak: "#9a4d0f", peakBand: "#f6e9d3",
  settle: "#2d7a4c", settleBand: "#dcefe2", ink: "#1d2b30", muted: "#56666c", grid: "#e7ece9",
};
const CITE_LABEL: Record<string, string> = {
  baseline: "baseline", peak: "peak", timeToPeakMin: "time to peak", rise: "rise", noRise: "no-rise flag",
  settleStatus: "settle status", settleMin: "settle time", peakAtWindowEnd: "still-rising flag",
};
const ROWS = [
  { key: "baseline", label: "Baseline", cites: ["baseline"] },
  { key: "peak", label: "Peak", cites: ["peak"] },
  { key: "time", label: "Time to peak", cites: ["timeToPeakMin", "peakAtWindowEnd"] },
  { key: "rise", label: "Rise", cites: ["rise", "noRise"] },
  { key: "settle", label: "Back near baseline", cites: ["settleStatus", "settleMin"] },
];

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} returned ${r.status}`);
  return (await r.json()) as T;
}
const toMin = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;
const clock = (ts: string) => ts.slice(11, 16);
const day = (ts: string) =>
  new Date(`${ts}:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const riseText = (r: number) => (r > 0 ? `+${r} mg/dL` : `No rise (${r} mg/dL)`);

function tagFor(m: Meal): { text: string; kind: "ok" | "skip" | "plain" } {
  if (m.status === "skipped") return { text: m.skip === "overlap" ? "Overlaps another meal" : "Not enough readings", kind: "skip" };
  return m.has_explanation ? { text: "Explained", kind: "ok" } : { text: "Numbers only", kind: "plain" };
}
function plainIssue(x: Issue): string {
  if (x.rule !== "extra-citation") return `Fails: ${x.message}`;
  const key = /cites (\w+)/.exec(x.message)?.[1] ?? "";
  const name = CITE_LABEL[key] ?? key;
  return x.message.includes("false")
    ? `Also lists the ${name}, which doesn't apply to this meal.`
    : `Also lists the ${name} without stating it.`;
}
function factValue(key: string, f: Facts): string {
  if (key === "baseline") return `${f.baseline} mg/dL`;
  if (key === "peak") return `${f.peak} mg/dL`;
  if (key === "time") return `${f.timeToPeakMin} minutes after the meal${f.peakAtWindowEnd ? " (may still have been rising)" : ""}`;
  if (key === "rise") return `${f.rise} mg/dL${f.noRise ? " (no rise)" : ""}`;
  return f.settleStatus === "settled" ? `${f.settleMin} minutes after the meal` : "Did not return within the window";
}
function factHelp(key: string, w?: Windows): string {
  if (!w) return "";
  if (key === "baseline") return `Median reading in the ${w.baseline_min} minutes before the meal.`;
  if (key === "peak") return `Highest reading in the ${w.peak_min} minutes after the meal.`;
  if (key === "time") return "From the meal to the peak.";
  if (key === "rise") return "Peak minus baseline.";
  return `First reading after the peak within ${w.settle_margin_mg_dl} mg/dL of baseline, up to ${w.settle_min} minutes.`;
}
function gateLine(g: Gate): { text: string; pass: boolean | null } {
  const n = (k: string) => (typeof g[k] === "number" ? (g[k] as number) : null);
  if (!g.available) return { text: `${cap(g.name)}: not run yet`, pass: null };
  const pair = (a: number | null, b: number | null, text: (a: number, b: number) => string, ok: (a: number, b: number) => boolean) =>
    a !== null && b !== null ? { text: text(a, b), pass: ok(a, b) } : null;
  const line =
    g.name === "handcheck" ? pair(n("matched"), n("total"), (a, b) => `${a} of ${b} hand-checked meals match the code`, (a, b) => a === b)
    : g.name === "verifier" ? pair(n("passed"), n("checked"), (a, b) => `${a} of ${b} explanations pass the verifier`, (a, b) => a === b)
    : g.name === "planted" ? pair(n("caught"), n("planted"), (a, b) => `${a} of ${b} planted errors caught`, (a, b) => a === b)
    : g.name === "review" ? pair(n("flagged_after_verifier_pass"), n("verifier_passed_sentences"),
      (a, b) => `${a} of ${b} verified sentences flagged in human review`, (a) => a === 0)
    : g.name === "plausibility" ? pair(n("flagged"), n("audited"), (a, b) => `${a} of ${b} meals flagged as implausible`, (a) => a === 0)
    : null;
  if (line) return line;
  const raw = Object.entries(g).filter(([, v]) => typeof v === "number").map(([k, v]) => `${k} ${String(v)}`).join(", ");
  return { text: `${cap(g.name)}: ${raw || "no counts in this file"}`, pass: null };
}

function WindowChart(props: {
  mealTs: string; readings: Reading[]; meals: Meal[]; facts: Facts; w: Windows;
  cited: { baseline: number[]; peak: number[]; settle: number[] }; focus: string[];
}) {
  const { mealTs, readings, meals, facts, w, cited, focus } = props;
  const t0 = toMin(mealTs);
  const lo = -w.baseline_min - 10;
  const hi = w.settle_min + 10;
  const pts = readings.map((r) => ({ x: toMin(r.ts) - t0, g: r.glucose_mg_dl, id: r.id })).filter((p) => p.x >= lo && p.x <= hi);
  const byId = new Map(pts.map((p) => [p.id, p]));
  const others = meals.filter((m) => m.ts !== mealTs).map((m) => toMin(m.ts) - t0).filter((x) => x > lo && x < hi);
  const on = (keys: string[]) => focus.some((k) => keys.includes(k));
  const peak = byId.get(cited.peak[0]);
  const settle = cited.settle.length ? byId.get(cited.settle[0]) : undefined;
  const ticks = [-w.baseline_min, ...Array.from({ length: Math.floor(w.settle_min / 30) + 1 }, (_, i) => i * 30)];
  const summary =
    `Glucose from ${w.baseline_min} minutes before to ${w.settle_min} minutes after the meal. ` +
    `Blue shading is the baseline window, amber is the peak window, the dashed line is the baseline (${facts.baseline} mg/dL), ` +
    `and the green band is within ${w.settle_margin_mg_dl} mg/dL of it.`;
  const band = (value: string) => ({ value, position: "insideBottomLeft" as const, offset: 8, fill: C.muted, fontSize: 12 });
  return (
    <figure className="window" style={{ margin: 0 }}>
      <div role="img" aria-label={summary} style={{ width: "100%", height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={pts} margin={{ top: 28, right: 24, bottom: 24, left: 4 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <ReferenceArea x1={-w.baseline_min} x2={0} fill={C.baseBand} fillOpacity={on(["baseline"]) ? 1 : 0.75} label={band("Baseline window")} />
            <ReferenceArea x1={0} x2={w.peak_min} fill={C.peakBand} fillOpacity={on(["peak", "timeToPeakMin", "peakAtWindowEnd"]) ? 1 : 0.65}
              label={band("Peak window")} />
            <ReferenceArea x1={facts.timeToPeakMin} x2={w.settle_min} y1={facts.baseline} y2={facts.baseline + w.settle_margin_mg_dl}
              fill={C.settleBand} fillOpacity={on(["settleStatus", "settleMin"]) ? 1 : 0.8} />
            <XAxis dataKey="x" type="number" domain={[lo, hi]} ticks={ticks} tick={{ fontSize: 12, fill: C.muted }}
              tickFormatter={(v: number) => (v === 0 ? "Meal" : `${v > 0 ? "+" : ""}${v}`)}
              label={{ value: "Minutes from the meal", position: "insideBottom", offset: -14, fill: C.muted, fontSize: 12 }} />
            <YAxis width={46} domain={["auto", "auto"]} tick={{ fontSize: 12, fill: C.muted }}
              label={{ value: "mg/dL", angle: -90, position: "insideLeft", fill: C.muted, fontSize: 12 }} />
            <ReferenceLine y={facts.baseline} stroke={C.base} strokeDasharray="5 4" strokeWidth={on(["baseline", "rise"]) ? 2.5 : 1.5}
              label={{ value: `Baseline ${facts.baseline}`, position: "insideTopRight", fill: C.base, fontSize: 12 }} />
            <ReferenceLine x={0} stroke={C.ink} strokeWidth={1.5} />
            {others.map((x) => (
              <ReferenceLine key={x} x={x} stroke={C.muted} strokeDasharray="2 4"
                label={{ value: "Other meal", position: "top", fill: C.muted, fontSize: 11 }} />
            ))}
            <Line dataKey="g" type="monotone" dot={false} stroke={C.glucose} strokeWidth={2.25} isAnimationActive={false} />
            {cited.baseline.map((id) => byId.get(id)).filter((p) => p !== undefined).map((p) => (
              <ReferenceDot key={`b${p.id}`} x={p.x} y={p.g} r={on(["baseline"]) ? 5 : 3.5} fill={C.base} stroke="#fff" />
            ))}
            {peak && (
              <ReferenceDot x={peak.x} y={peak.g} r={on(["peak", "timeToPeakMin", "rise"]) ? 8 : 6} fill={C.peak} stroke="#fff"
                label={{ value: `Peak ${facts.peak}`, position: "top", fill: C.peak, fontSize: 12 }} />
            )}
            {settle && (
              <ReferenceDot x={settle.x} y={settle.g} r={on(["settleStatus", "settleMin"]) ? 8 : 6} fill={C.settle} stroke="#fff"
                label={{ value: "Back near baseline", position: "right", offset: 10, fill: C.settle, fontSize: 12 }} />
            )}
            <Tooltip formatter={(v) => [`${String(v)} mg/dL`, "Glucose"]} labelFormatter={(v) => `${String(v)} minutes from the meal`} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption>{summary}</figcaption>
    </figure>
  );
}

export default function App() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [gates, setGates] = useState<Gate[]>([]);
  const [pid, setPid] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<{ readings: Reading[]; meals: Meal[] } | null>(null);
  const [mealTs, setMealTs] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [focus, setFocus] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    get<{ participants: Participant[] }>("/api/participants")
      .then((d) => {
        setParticipants(d.participants);
        if (d.participants[0]) setPid(d.participants[0].id);
      })
      .catch((e: Error) => setError(e.message));
    get<{ gates: Gate[] }>("/api/gates").then((d) => setGates(d.gates)).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!pid) return;
    let live = true;
    get<{ readings: Reading[]; meals: Meal[] }>(`/api/participants/${pid}/timeline`)
      .then((d) => {
        if (!live) return;
        setTimeline(d);
        // Open the first explained meal, so a first-time visitor sees a complete example straight away.
        const first = d.meals.find((m) => m.has_explanation) ?? d.meals[0];
        setMealTs(first ? first.ts : null);
      })
      .catch((e: Error) => setError(e.message));
    return () => { live = false; };
  }, [pid]);

  useEffect(() => {
    if (!pid || !mealTs) return;
    let live = true;
    get<Detail>(`/api/participants/${pid}/meals/${mealTs}`)
      .then((d) => { if (live) setDetail(d); })
      .catch((e: Error) => setError(e.message));
    return () => { live = false; };
  }, [pid, mealTs]);

  const choosePid = (id: string) => { setPid(id); setTimeline(null); setMealTs(null); setDetail(null); setFocus([]); };
  const chooseMeal = (ts: string) => { if (ts === mealTs) return; setMealTs(ts); setDetail(null); setFocus([]); };

  const shown = detail && detail.ts === mealTs && detail.participant_id === pid ? detail : null;
  const days = new Map<string, Meal[]>();
  for (const m of timeline?.meals ?? []) days.set(m.ts.slice(0, 10), [...(days.get(m.ts.slice(0, 10)) ?? []), m]);
  const lit = (cites: string[]) => focus.some((k) => cites.includes(k));
  const overview = (timeline?.readings ?? []).map((r) => ({ t: toMin(r.ts), g: r.glucose_mg_dl }));

  return (
    <main className="page">
      <header className="intro">
        <h1>GlucoTrace</h1>
        <p className="lede">
          See how glucose responded to each meal, read a plain-language explanation of it, and check every number yourself.
        </p>
        <ol className="steps">
          <li><strong>Code computes</strong><span>Baseline, peak, rise and settle time, from the CGM readings.</span></li>
          <li><strong>Claude explains</strong><span>A short explanation that may only use those numbers.</span></li>
          <li><strong>Code checks</strong><span>Every number in every sentence must match. Failures are never shown as fact.</span></li>
        </ol>
      </header>

      {error && <p className="error" role="alert">Couldn't load data ({error}). Start the API and the page with <code>pnpm dev</code>.</p>}

      <section className="gates" aria-labelledby="gates-h">
        <h2 id="gates-h">How it was checked</h2>
        <ul className="gate-list">
          {gates.map((g) => {
            const line = gateLine(g);
            return (
              <li key={g.name}>
                <p className="gate-text">{line.text}</p>
                {line.pass === true && <span className="gate-state">Passed</span>}
                {line.pass === false && <span className="gate-state" style={{ color: "var(--fail)" }}>Did not pass</span>}
                <p className="gate-src">{g.file}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="explore">
        <nav className="rail" aria-label="Meals">
          <label htmlFor="pid">Participant</label>
          <select id="pid" value={pid ?? ""} onChange={(e) => choosePid(e.target.value)}>
            {participants.map((p) => <option key={p.id} value={p.id}>{p.id}, {p.a1c_band ?? "A1c unknown"}</option>)}
          </select>
          {[...days.entries()].map(([d, meals]) => (
            <div key={d}>
              <h2 className="day">{day(meals[0].ts)}</h2>
              <ul className="meal-list">
                {meals.map((m) => {
                  const tag = tagFor(m);
                  return (
                    <li key={m.ts}>
                      <button type="button" aria-pressed={m.ts === mealTs} onClick={() => chooseMeal(m.ts)}>
                        <span className="when">{clock(m.ts)}</span>
                        <span>{cap(m.meal_type)}</span>
                        <span className="state">
                          <span className={`tag ${tag.kind}`}>{tag.text}</span>
                          {m.response && <span className="rise">{riseText(m.response.rise_mg_dl)}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div>
          {timeline && timeline.readings.length > 0 && (
            <div className="overview" aria-hidden="true">
              <p>Two days at a glance, meals marked. The chosen meal is the amber line.</p>
              <div style={{ width: "100%", height: 80 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overview} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                    <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} hide />
                    <YAxis domain={["auto", "auto"]} hide />
                    {timeline.meals.map((m) => (
                      <ReferenceLine key={m.ts} x={toMin(m.ts)} stroke={m.ts === mealTs ? C.peak : C.grid} strokeWidth={m.ts === mealTs ? 2.5 : 1.5} />
                    ))}
                    <Line dataKey="g" type="monotone" dot={false} stroke={C.glucose} strokeWidth={1.25} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <section className="meal" aria-live="polite" aria-labelledby="meal-h">
            {!mealTs && <h2 id="meal-h">Choose a meal to see its numbers and explanation</h2>}
            {mealTs && !shown && <h2 id="meal-h">Loading the meal…</h2>}

            {shown && shown.status === "skipped" && (
              <>
                <h2 id="meal-h">{cap(shown.meal_type)}, {day(shown.ts)} at {clock(shown.ts)}</h2>
                <p className="meal-sub">Logged in {shown.meal_source.replace("record: ", "")}.</p>
                <div className="skipped">
                  <p className="tag skip">{shown.skip === "overlap" ? "Overlaps another meal" : "Not enough readings"}</p>
                  <p>
                    {shown.skip === "overlap"
                      ? "Meals this close together have overlapping glucose responses, so no rise can be credited to this one meal."
                      : "There weren't enough CGM readings around this meal to compute its numbers honestly."}{" "}
                    It was never sent to Claude.
                  </p>
                  {shown.nearby_meals && shown.nearby_meals.length > 0 && shown.rule && (
                    <p>
                      Meals within {shown.rule.overlap_min} minutes:{" "}
                      {shown.nearby_meals.map((m) => `${cap(m.meal_type)} at ${clock(m.ts)}`).join(", ")}.
                    </p>
                  )}
                  <p className="hint">Rule from the metric definitions: {shown.skip_reason}.</p>
                </div>
              </>
            )}

            {shown && shown.status === "computed" && shown.facts && (
              <>
                <h2 id="meal-h">{cap(shown.meal_type)}, {day(shown.ts)} at {clock(shown.ts)}</h2>
                <p className="meal-sub">Logged in {shown.meal_source.replace("record: ", "")}.</p>

                {shown.windows && shown.cited_reading_ids && timeline && (
                  <WindowChart mealTs={shown.ts} readings={timeline.readings} meals={timeline.meals} facts={shown.facts}
                    w={shown.windows} cited={shown.cited_reading_ids} focus={focus} />
                )}

                <div className="meal-body">
                  <div>
                    <h3>The numbers</h3>
                    <table className="facts">
                      <tbody>
                        {ROWS.map((row) => (
                          <tr key={row.key} className={`k-${row.key}${lit(row.cites) ? " lit" : ""}`}>
                            <th scope="row">{row.label}</th>
                            <td>{factValue(row.key, shown.facts!)}<span className="help">{factHelp(row.key, shown.windows)}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    {shown.explanation ? (
                      <>
                        <div className="exp-head">
                          <h3>What Claude wrote</h3>
                          <p className={`badge ${shown.explanation.pass ? "ok" : "bad"}`}>
                            {shown.explanation.pass ? "Verified by code" : "Failed verification, not shown as fact"}
                          </p>
                        </div>
                        <p className="hint">Hover over or tab to a sentence to highlight the numbers it uses.</p>
                        <ol className={`sentences${shown.explanation.pass ? "" : " failed"}`}>
                          {shown.explanation.sentences.map((s, i) => (
                            <li key={i} tabIndex={0}
                              onFocus={() => setFocus(s.cites)} onBlur={() => setFocus([])}
                              onMouseEnter={() => setFocus(s.cites)} onMouseLeave={() => setFocus([])}>
                              <span className="words">{s.text}</span>
                              <span className="uses">Uses: {s.cites.map((c) => CITE_LABEL[c] ?? c).join(", ")}</span>
                              {s.issues.map((x, j) => (
                                <span key={j} className={`issue ${x.severity}`}>{plainIssue(x)}</span>
                              ))}
                            </li>
                          ))}
                        </ol>
                        <p className="byline">Written by {shown.explanation.model}. Every number was checked against the table by the verifier.</p>
                      </>
                    ) : (
                      <p>No recorded explanation for this meal.</p>
                    )}
                  </div>
                </div>

                {timeline && shown.windows && (
                  <details>
                    <summary>Readings in this window, with their source rows</summary>
                    <div className="table-wrap">
                      <table className="readings">
                        <thead><tr><th scope="col">Minutes from meal</th><th scope="col">Glucose (mg/dL)</th><th scope="col">Source</th></tr></thead>
                        <tbody>
                          {timeline.readings
                            .map((r) => ({ r, x: toMin(r.ts) - toMin(shown.ts) }))
                            .filter(({ x }) => x >= -shown.windows!.baseline_min && x <= shown.windows!.settle_min)
                            .map(({ r, x }) => (
                              <tr key={r.id}><td>{x > 0 ? `+${x}` : x}</td><td>{r.glucose_mg_dl}</td><td>{r.source.replace("record: ", "")}</td></tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      <footer className="limits">
        <h2>Limits and sources</h2>
        <ul>
          <li>A CGM measures fluid under the skin, so it lags blood glucose by several minutes.</li>
          <li>Explanations describe numbers only. They give no cause and no advice, because the data can't support one. Not medical advice.</li>
          <li>Meals logged close together are not explained, because their glucose responses overlap.</li>
          <li>A small sample: 2 participants here, about 10 in the full audit. Patterns are observations, not findings.</li>
          <li>Data: CGMacros (PhysioNet), CC BY-NC-SA 4.0. Code: MIT.</li>
        </ul>
      </footer>
    </main>
  );
}
