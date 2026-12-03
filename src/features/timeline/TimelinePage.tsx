/**
 * The main view for appointments: every prescription change on one time axis with mood, weight and questionnaires.
 * Tap a dashed line (or a change in the list) to see what changed and how mood and weight moved around it.
 */
import { useMemo, useState } from "react";
import { addDays, diffDays, fmtDate, parseDate, today } from "../../domain/dates";
import { decimalSep, formatNumber } from "../../domain/excel";
import { buildHistory, medKey, sortedRx } from "../../domain/medications";
import { dayDownUp, isMixed } from "../../domain/mood";
import { SCALES } from "../../domain/scales";
import { mean } from "../../domain/stats";
import { beforeAfter, bandsIn, changesByDate } from "../../domain/timeline";
import type { MedChange } from "../../domain/timeline";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { ChangeLines, MED_ROW, MedRows } from "../../ui/MedBand";

type Range = "3m" | "1y" | "all";
const W = 320;

export function TimelinePage() {
  const { data } = useMojo();
  const t = today();
  const sep = decimalSep(data.settings);
  const [range, setRange] = useState<Range>("1y");
  const [sel, setSel] = useState<string | null>(null);

  const firsts = [sortedRx(data.prescriptions)[0]?.date, Object.keys(data.days).sort()[0], [...data.weights].sort((a, b) => (a.date < b.date ? -1 : 1))[0]?.date].filter(Boolean) as string[];
  const earliest = firsts.length ? firsts.sort()[0] : addDays(t, -90);
  const from = range === "3m" ? addDays(t, -90) : range === "1y" ? addDays(t, -365) : (earliest < addDays(t, -90) ? earliest : addDays(t, -90));
  const span = Math.max(1, diffDays(from, t) + 1);
  const step = span <= 120 ? 1 : 7;

  const history = useMemo(() => buildHistory(data.prescriptions, data.helped), [data.prescriptions, data.helped]);
  const bands = bandsIn(history, from, t);
  const groups = changesByDate(data.prescriptions).filter((g) => g.date >= from && g.date <= t);
  const allGroups = changesByDate(data.prescriptions);

  const x = (d: string) => (diffDays(from, d) / span) * W;
  const xr = (d: string) => (diffDays(from, addDays(d, 1)) / span) * W;

  // Layout, top to bottom.
  const axisH = 14;
  const medTop = axisH + 4, medH = bands.length ? bands.length * MED_ROW + 6 : 0;
  const moodTop = medTop + medH + 14, moodH = 96, moodMid = moodTop + moodH / 2, unit = moodH / 2 / 5;
  const ws = data.weights.filter((w) => w.date >= from && w.date <= t).sort((a, b) => (a.date < b.date ? -1 : 1));
  const wTop = moodTop + moodH + 16, wH = ws.length ? 70 : 0;
  const sc = data.scales.filter((r) => r.date >= from && r.date <= t);
  const sTop = wTop + wH + (ws.length ? 16 : 0), sH = sc.length ? 14 : 0;
  const H = sTop + sH + 4;

  const moodBars: { d: string; down: number; up: number }[] = [];
  for (let d = from; d <= t; d = addDays(d, step)) {
    const du = Array.from({ length: step }, (_, i) => addDays(d, i)).filter((x2) => x2 <= t).map((x2) => dayDownUp(data.days[x2])).filter((v): v is NonNullable<typeof v> => v != null);
    if (du.length) moodBars.push({ d, down: mean(du.map((v) => v.down))!, up: mean(du.map((v) => v.up))! });
  }
  const lo = ws.length ? Math.floor(Math.min(...ws.map((w) => w.kg)) - 1) : 0, hi = ws.length ? Math.ceil(Math.max(...ws.map((w) => w.kg)) + 1) : 1;
  const wy = (kg: number) => wTop + (1 - (kg - lo) / (hi - lo)) * wH;
  const ticks = axisTicks(from, t, span);
  const selGroup = allGroups.find((g) => g.date === sel) ?? null;

  return (
    <>
      <PageHeader title="Timeline" />
      <p className="s13 muted">Medications, mood and weight on one time axis. Tap a dashed line to see what changed and what happened around it.</p>
      <div className="seg" role="group" aria-label="Period">
        {([["3m", "3 months"], ["1y", "1 year"], ["all", "Everything"]] as [Range, string][]).map(([v, l]) => <button key={v} aria-pressed={range === v} onClick={() => { setRange(v); setSel(null); }}>{l}</button>)}
      </div>
      <section className="card pad col" style={{ gap: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Timeline from ${fmtDate(from, { month: "short", year: "numeric" })} to today: medications, mood${ws.length ? ", weight" : ""}`}>
          {ticks.map((k) => <g key={k.d}><line x1={x(k.d)} x2={x(k.d)} y1={axisH} y2={H} stroke="var(--divider)" /><text x={x(k.d) + 2} y={10} style={{ fontSize: 9 }}>{k.label}</text></g>)}
          {bands.length > 0 ? <MedRows bands={bands} left={x} right={xr} top={medTop} /> : <text x={2} y={medTop + 10} style={{ fontSize: 10 }}>No prescriptions yet: add them in Medications</text>}
          <text x={2} y={moodTop - 3} style={{ fontSize: 9, fontWeight: 600 }}>Mood ↑ up / ↓ down{step === 7 ? " (weekly average)" : ""}</text>
          <line x1={0} x2={W} y1={moodMid} y2={moodMid} stroke="var(--border)" />
          {moodBars.map((b) => {
            const bx = x(b.d), bw = Math.max(1.5, xr(addDays(b.d, step - 1)) - bx - (step === 1 && span < 60 ? 1 : 0.4));
            return (
              <g key={b.d}>
                {b.up > 0 && <rect x={bx} y={moodMid - b.up * unit} width={bw} height={b.up * unit} fill="var(--high)" />}
                {b.down > 0 && <rect x={bx} y={moodMid} width={bw} height={b.down * unit} fill="var(--low)" />}
                {isMixed({ down: Math.round(b.down), up: Math.round(b.up) }) && <circle cx={bx + bw / 2} cy={moodMid} r={2.5} fill="var(--warn)" />}
              </g>
            );
          })}
          {!moodBars.length && <text x={W / 2} y={moodMid - 4} textAnchor="middle" style={{ fontSize: 10 }}>No mood logged in this period</text>}
          {ws.length > 0 && (
            <g>
              <text x={2} y={wTop - 4} style={{ fontSize: 9, fontWeight: 600 }}>Weight {formatNumber(lo, sep)}–{formatNumber(hi, sep)} kg</text>
              <polyline points={ws.map((w) => `${x(w.date) + 1},${wy(w.kg)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth={1.8} />
              {ws.map((w) => <circle key={w.id} cx={x(w.date) + 1} cy={wy(w.kg)} r={2.6} fill="var(--card)" stroke="var(--accent)" strokeWidth={1.5} />)}
            </g>
          )}
          {sc.length > 0 && (
            <g>
              <text x={2} y={sTop + 9} style={{ fontSize: 9, fontWeight: 600 }}>Scales</text>
              {sc.map((r) => <circle key={r.id} cx={x(r.date) + 1} cy={sTop + 6} r={3} fill={r.total >= SCALES[r.scale].flagAt ? "var(--warn)" : "var(--bar)"} />)}
            </g>
          )}
          <ChangeLines dates={groups.map((g) => g.date)} x={(d) => x(d) + 0.5} top={medTop} bottom={H} />
          {groups.map((g) => (
            <g key={g.date} onClick={() => setSel(g.date)} style={{ cursor: "pointer" }}>
              <rect x={x(g.date) - 7} y={0} width={14} height={H} fill="transparent" />
              <circle cx={x(g.date) + 0.5} cy={axisH} r={sel === g.date ? 5 : 3.5} fill={sel === g.date ? "var(--accent)" : "var(--card)"} stroke="var(--accent)" strokeWidth={1.5} />
            </g>
          ))}
        </svg>
        <div className="legend">
          <span><i className="sw" style={{ background: "var(--tint)", border: "1px solid var(--accent)" }} />Medication, mg a day</span>
          <span><i style={{ width: 14, borderTop: "2px dashed var(--accent)" }} />Change</span>
          <span><i className="sw" style={{ background: "var(--high)" }} />Up</span>
          <span><i className="sw" style={{ background: "var(--low)" }} />Down</span>
          {sc.length > 0 && <span><i className="sw" style={{ borderRadius: 999, background: "var(--warn)" }} />Scale above its threshold</span>}
        </div>
      </section>

      {selGroup ? <ChangeDetail date={selGroup.date} changes={selGroup.changes} onClose={() => setSel(null)} /> : groups.length > 0 && <p className="small muted">Tap a dashed line, or a change below.</p>}

      {allGroups.length > 0 && (
        <section className="card pad col" style={{ gap: 6 }}>
          <h2>Changes</h2>
          <div className="list">
            {[...allGroups].reverse().map((g) => (
              <button key={g.date} className="hist" aria-pressed={sel === g.date} onClick={() => { setSel(g.date); if (g.date < from) setRange("all"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <span style={{ fontWeight: 600 }}>{fmtDate(g.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className="small muted" style={{ gridColumn: "1 / span 2" }}>{g.changes.map((c) => c.text).join(" · ")}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="card pad col" style={{ gap: 8 }}>
          <div className="between"><h2>Each medication</h2><a className="link" href="#meds">Edit</a></div>
          {[...history].reverse().map((h) => {
            const n = data.medNotes[h.key] ?? {};
            const s0 = h.segments[0], s1 = h.segments[h.segments.length - 1];
            return (
              <div key={h.key} className="col" style={{ gap: 2, paddingTop: 8, borderTop: "1px solid var(--divider)" }}>
                <span style={{ fontWeight: 600 }}>{h.name} {h.current ? `· ${s1.dailyMg} mg a day now` : "· stopped"}</span>
                <span className="small muted">{fmtDate(s0.from, { month: "short", year: "numeric" })} → {s1.to ? fmtDate(s1.to, { month: "short", year: "numeric" }) : "now"} · doses {Array.from(new Set(h.segments.map((s) => s.dailyMg))).join(" → ")} mg · helped: {h.helped ?? "not rated"}</span>
                {n.sideEffects && <span className="s13">Side effects: {n.sideEffects}</span>}
                {n.whyStopped && <span className="s13">Why stopped: {n.whyStopped}</span>}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}

function ChangeDetail({ date, changes, onClose }: { date: string; changes: MedChange[]; onClose: () => void }) {
  const { data } = useMojo();
  const sep = decimalSep(data.settings);
  const ba = beforeAfter(date, data.days, data.weights);
  const rx = data.prescriptions.find((p) => p.date === date);
  const f = (v: number | null) => (v == null ? "–" : v.toFixed(1));
  const moodLine = (w: typeof ba.before) => (w.days ? `down ${f(w.down)} · up ${f(w.up)} (${w.days} days logged)` : "not logged");
  const wb = ba.weightBefore, wa = ba.weightAfter;
  const notes = Array.from(new Set(changes.map((c) => c.med).filter(Boolean))).map((m) => [m, data.medNotes[medKey(m)]] as const).filter(([, n]) => n?.sideEffects || n?.whyStopped);
  return (
    <section className="card pad col editing" style={{ gap: 10 }}>
      <div className="between">
        <h2>{fmtDate(date, { day: "numeric", month: "long", year: "numeric" })}</h2>
        <button className="link" onClick={onClose}>Close</button>
      </div>
      <div className="col" style={{ gap: 4 }}>
        {changes.map((c, i) => <span key={i} style={{ fontWeight: 600 }}>{c.text}</span>)}
        {rx?.doctor && <span className="small muted">Prescribed by {rx.doctor}</span>}
        {rx?.note && <span className="small muted">Note: {rx.note}</span>}
      </div>
      <div className="col" style={{ gap: 4, paddingTop: 8, borderTop: "1px solid var(--divider)" }}>
        <span className="lab">Mood, 4 weeks before → 4 weeks after</span>
        <span className="s13">Before: {moodLine(ba.before)}</span>
        <span className="s13">After: {moodLine(ba.after)}</span>
      </div>
      <div className="col" style={{ gap: 4, paddingTop: 8, borderTop: "1px solid var(--divider)" }}>
        <span className="lab">Weight</span>
        <span className="s13">
          {wb ? `${formatNumber(wb.kg, sep)} kg (${fmtDate(wb.date, { day: "numeric", month: "short", year: "numeric" })})` : "No weight before"}
          {" → "}
          {wa ? `${formatNumber(wa.kg, sep)} kg (${fmtDate(wa.date, { day: "numeric", month: "short", year: "numeric" })})` : "no weight in the 4 months after"}
          {wb && wa ? ` · ${wa.kg - wb.kg >= 0 ? "+" : "−"}${formatNumber(Math.abs(wa.kg - wb.kg), sep)} kg` : ""}
        </span>
      </div>
      {notes.map(([m, n]) => (
        <div key={m} className="col" style={{ gap: 2, paddingTop: 8, borderTop: "1px solid var(--divider)" }}>
          <span className="lab">{m}</span>
          {n?.sideEffects && <span className="s13">Side effects: {n.sideEffects}</span>}
          {n?.whyStopped && <span className="s13">Why stopped: {n.whyStopped}</span>}
        </div>
      ))}
      <span className="small muted">Averages of what you logged. Many things change mood and weight; this shows timing, not cause.</span>
    </section>
  );
}

/** Month or year marks along the top, never too crowded. */
function axisTicks(from: string, to: string, span: number): { d: string; label: string }[] {
  const out: { d: string; label: string }[] = [];
  const start = parseDate(from);
  if (span > 800) {
    for (let y = start.getFullYear() + 1; `${y}-01-01` <= to; y++) out.push({ d: `${y}-01-01`, label: String(y) });
    return out;
  }
  const every = span > 400 ? 3 : span > 150 ? 2 : 1;
  for (let m = new Date(start.getFullYear(), start.getMonth() + 1, 1); ; m = new Date(m.getFullYear(), m.getMonth() + every, 1)) {
    const d = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-01`;
    if (d > to) break;
    out.push({ d, label: m.toLocaleDateString("en-GB", { month: "short" }) + (m.getMonth() === 0 ? ` ${m.getFullYear()}` : "") });
  }
  return out;
}
