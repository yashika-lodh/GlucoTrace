import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import "./App.css";

type Participant = { id: string; a1c_band: string | null };
type Reading = { id: number; ts: string; glucose_mg_dl: number; source: string };
type Meal = { ts: string; meal_type: string; status: "computed" | "skipped"; skip_reason: string | null; has_explanation: boolean; source: string };
type Issue = { where: string; severity: "fail" | "warn"; rule: string; message: string };
type Facts = {
  baseline: number; peak: number; timeToPeakMin: number; rise: number; noRise: boolean;
  settleStatus: string; settleMin: number | null; peakAtWindowEnd: boolean; source: string;
};
type Detail = {
  participant_id: string; ts: string; meal_type: string; meal_source: string; status: "computed" | "skipped";
  skip_reason?: string; facts?: Facts; cited_reading_ids?: { baseline: number[]; peak: number[]; settle: number[] };
  explanation: null | {
    model: string; pass: boolean; source: string;
    sentences: { text: string; cites: string[]; issues: Issue[] }[]; explanation_issues: Issue[];
  };
};
type Gate = { name: string; file: string; available: boolean; [key: string]: unknown };

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} returned ${r.status}`);
  return (await r.json()) as T;
}
const toMin = (ts: string) => Date.parse(`${ts}:00Z`) / 60000;
const label = (ts: string) => `${ts.slice(5, 10)} ${ts.slice(11, 16)}`;
const fromMin = (m: number) => new Date(m * 60000).toISOString().slice(5, 16).replace("T", " ");
const DOT = { baseline: "#2563eb", peak: "#b45309", settle: "#15803d" } as const;

export default function App() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [gates, setGates] = useState<Gate[]>([]);
  const [pid, setPid] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<{ readings: Reading[]; meals: Meal[] } | null>(null);
  const [mealTs, setMealTs] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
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
      .then((d) => { if (live) setTimeline(d); })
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

  const choosePid = (id: string) => { setPid(id); setTimeline(null); setMealTs(null); setDetail(null); };
  const chooseMeal = (ts: string) => { setMealTs(ts); setDetail(null); };

  const data = (timeline?.readings ?? []).map((r) => ({ t: toMin(r.ts), g: r.glucose_mg_dl, id: r.id, ts: r.ts }));
  const byId = new Map(data.map((d) => [d.id, d]));
  const shown = detail && detail.ts === mealTs && detail.participant_id === pid ? detail : null;
  const cited = shown?.cited_reading_ids;
  const times = (ids: number[]) => ids.map((id) => byId.get(id)?.ts.slice(11, 16)).filter(Boolean).join(", ");

  return (
    <main className="app">
      <h1>GlucoTrace</h1>
      <p className="note">
        Meal-by-meal glucose explanations you can check: code computes, Claude explains, code checks every number.
        CGMacros data (PhysioNet, CC BY-NC-SA 4.0). Not medical advice.
      </p>
      {error && <p className="error" role="alert">Could not load data: {error}</p>}

      <label>
        Participant{" "}
        <select value={pid ?? ""} onChange={(e) => choosePid(e.target.value)}>
          {participants.map((p) => (
            <option key={p.id} value={p.id}>{p.id} ({p.a1c_band ?? "A1c unknown"})</option>
          ))}
        </select>
      </label>

      {timeline && (
        <>
          <p id="chart-summary" className="note">
            {timeline.readings.length} CGM readings (mg/dL) from {label(timeline.readings[0].ts)} to{" "}
            {label(timeline.readings[timeline.readings.length - 1].ts)}, with {timeline.meals.length} logged meals
            marked as vertical lines.
          </p>
          <div className="chart" role="img" aria-label="Glucose over time with meals marked" aria-describedby="chart-summary">
            <LineChart width={940} height={300} data={data} margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={fromMin} />
              <YAxis unit=" mg/dL" width={90} domain={["auto", "auto"]} />
              <Tooltip labelFormatter={(m) => fromMin(Number(m))} formatter={(v) => [`${String(v)} mg/dL`, "glucose"]} />
              <Line type="monotone" dataKey="g" dot={false} isAnimationActive={false} stroke="#1f2937" />
              {timeline.meals.map((m) => (
                <ReferenceLine
                  key={m.ts} x={toMin(m.ts)}
                  stroke={m.ts === mealTs ? "#b45309" : "#9ca3af"}
                  strokeWidth={m.ts === mealTs ? 2 : 1}
                  strokeDasharray={m.ts === mealTs ? undefined : "4 4"}
                />
              ))}
              {cited && (["baseline", "peak", "settle"] as const).flatMap((kind) =>
                cited[kind].map((id) => {
                  const p = byId.get(id);
                  return p ? <ReferenceDot key={`${kind}-${id}`} x={p.t} y={p.g} r={kind === "baseline" ? 3 : 6} fill={DOT[kind]} stroke="none" /> : null;
                }),
              )}
            </LineChart>
          </div>
          <details>
            <summary>Readings table ({timeline.readings.length})</summary>
            <table className="readings">
              <thead><tr><th>Time</th><th>Glucose (mg/dL)</th><th>Source</th></tr></thead>
              <tbody>
                {timeline.readings.map((r) => (
                  <tr key={r.id}><td>{label(r.ts)}</td><td>{r.glucose_mg_dl}</td><td>{r.source}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}

      <div className="layout">
        <section aria-labelledby="meals-h">
          <h2 id="meals-h">Meals</h2>
          <ul className="meals">
            {(timeline?.meals ?? []).map((m) => (
              <li key={m.ts}>
                <button type="button" aria-pressed={m.ts === mealTs} onClick={() => chooseMeal(m.ts)}>
                  {label(m.ts)} · {m.meal_type} ·{" "}
                  {m.status === "skipped" ? `skipped: ${m.skip_reason}` : m.has_explanation ? "explained" : "computed"}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="detail-h" aria-live="polite">
          <h2 id="detail-h">Meal</h2>
          {!mealTs && <p>Choose a meal to see its numbers and explanation.</p>}
          {mealTs && !shown && <p>Loading…</p>}
          {shown && shown.status === "skipped" && (
            <p>{label(shown.ts)} {shown.meal_type}: skipped. {shown.skip_reason}</p>
          )}
          {shown && shown.status === "computed" && shown.facts && (
            <>
              <h3>{label(shown.ts)} {shown.meal_type}</h3>
              <table className="facts">
                <tbody>
                  <tr><th>Baseline</th><td>{shown.facts.baseline} mg/dL</td></tr>
                  <tr><th>Peak</th><td>{shown.facts.peak} mg/dL</td></tr>
                  <tr><th>Time to peak</th><td>{shown.facts.timeToPeakMin} minutes after the meal</td></tr>
                  <tr><th>Rise</th><td>{shown.facts.rise} mg/dL{shown.facts.noRise ? " (no rise)" : ""}</td></tr>
                  <tr>
                    <th>Settle</th>
                    <td>{shown.facts.settleStatus === "settled" ? `back near baseline ${shown.facts.settleMin} minutes after the meal` : "did not return near baseline in the window"}</td>
                  </tr>
                </tbody>
              </table>
              {cited && (
                <p className="note">
                  Cited readings: baseline from {times(cited.baseline)}; peak at {times(cited.peak)}
                  {cited.settle.length ? `; settled at ${times(cited.settle)}` : ""}. Marked on the chart (small blue
                  dots = baseline, large orange = peak, large green = settle).
                </p>
              )}
              <p className="src">Numbers: {shown.facts.source}. Meal: {shown.meal_source}.</p>

              {shown.explanation ? (
                <div>
                  <h3>Explanation: {shown.explanation.pass ? "Verified by code" : "Failed verification (not shown as fact)"}</h3>
                  <p className="note">Written by Claude ({shown.explanation.model}); every number checked by code against the facts above.</p>
                  <ol className={shown.explanation.pass ? "" : "failed"}>
                    {shown.explanation.sentences.map((s, i) => (
                      <li key={i}>
                        {s.text}
                        <span className="cites">Cites: {s.cites.join(", ")}</span>
                        {s.issues.map((x, j) => (
                          <span key={j} className={`issue ${x.severity}`}>{x.severity === "fail" ? "Fails" : "Note"}: {x.message}</span>
                        ))}
                      </li>
                    ))}
                  </ol>
                  <p className="note">
                    Limits: CGM measures fluid under the skin and lags blood glucose by several minutes. The explanation
                    describes numbers only; it gives no cause and no advice.
                  </p>
                </div>
              ) : (
                <p>No recorded explanation for this meal.</p>
              )}
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="gates-h">
        <h2 id="gates-h">Validation gates</h2>
        <ul>
          {gates.map((g) => (
            <li key={g.name}>
              <strong>{g.name}</strong>:{" "}
              {g.available
                ? Object.entries(g)
                    .filter(([k, v]) => !["name", "file", "available", "source"].includes(k) && (typeof v === "number" || typeof v === "string"))
                    .map(([k, v]) => `${k} ${String(v)}`)
                    .join(" · ")
                : "not run"}{" "}
              <span className="src">({g.file})</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
