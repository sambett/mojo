/**
 * Summary at the top of Charts: smooth curves over a soft gradient, one column per day (Mon … Sun).
 * Tabs follow the profile: Mood & energy (bipolar), Anxiety, Sleep. Tap a day to read its values.
 * The background tint follows the app colour and the mood colours (up warm on top, down blue below).
 * Curves are monotone (no invented peaks) and break where a day wasn't logged.
 */
import { useId, useState } from "react";
import { dayAnxiety, worstPanic } from "../../../domain/anxiety";
import { LC_LEVELS, LC_MAX } from "../../../domain/bipolar";
import { bandPath, monotonePath, runs } from "../../../domain/curve";
import type { Pt } from "../../../domain/curve";
import { fmtDate, hm, weekdayLetter } from "../../../domain/dates";
import { dayLC } from "../../../domain/mood";
import { sleepMinutes } from "../../../domain/rules";
import { ENERGY_MAX } from "../../../domain/signals";
import { usualSleep } from "../../../domain/stats";
import { t } from "../../../i18n";
import type { Days } from "./layout";

type Tab = "mood" | "anxiety" | "sleep";
const W = 320, H = 200, TOP = 14, BOT = 10;

export function SummaryWave({ dates, days, tabs, end }: { dates: string[]; days: Days; tabs: Tab[]; end: string }) {
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const [sel, setSel] = useState<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const cur = tabs.includes(tab) ? tab : tabs[0];
  const n = dates.length, col = W / n;
  const xs = dates.map((_, i) => col * i + col / 2);
  const plotH = H - TOP - BOT;

  // Each tab: value range, series, the band, and the text for a tapped day.
  let lo = 0, hi = 10, mid: number | null = null;
  let band: { lo: (number | null)[]; hi: (number | null)[] } | null = null;
  let main: (number | null)[] = [], second: (number | null)[] | null = null, ref: number | null = null;
  let marks: boolean[] = [];
  let axis: [number, string][] = [];
  let legend: [string, JSX.Element][] = [];
  let readOut = (_i: number) => "";
  const lc = dates.map((d) => dayLC(days[d]));

  if (cur === "mood") {
    lo = -LC_MAX; hi = LC_MAX; mid = 0;
    band = { lo: lc.map((x) => (x ? -x.down : null)), hi: lc.map((x) => (x ? x.up : null)) };
    main = lc.map((x) => (x ? x.up - x.down : null));
    second = dates.map((d) => (days[d]?.energy == null ? null : (days[d]!.energy! / ENERGY_MAX) * LC_MAX));
    axis = [[LC_MAX, t("up")], [0, t("usual")], [-LC_MAX, t("down")]];
    legend = [[t("Mood"), <i key="m" style={{ width: 16, borderTop: "3px solid var(--ink)" }} />], [t("Down ↔ up range"), <i key="b" className="sw" style={{ background: "var(--accent)", opacity: 0.35 }} />], [t("Energy"), <i key="e" style={{ width: 16, borderTop: "2px dashed var(--accent)" }} />]];
    readOut = (i) => {
      const x = lc[i], e = days[dates[i]]?.energy;
      return [x ? `${t("down")} ${t(LC_LEVELS[x.down].word).toLowerCase()}, ${t("up")} ${t(LC_LEVELS[x.up].word).toLowerCase()}` : t("mood not logged"), e != null ? `${t("energy")} ${e > 0 ? "+" : ""}${e}` : ""].filter(Boolean).join(" · ");
    };
  } else if (cur === "anxiety") {
    const a = dates.map((d) => dayAnxiety(days[d]));
    band = { lo: a.map((x) => (x.peak != null ? x.avg ?? x.peak : null)), hi: a.map((x) => x.peak) };
    main = a.map((x) => x.avg ?? x.peak);
    marks = dates.map((d) => worstPanic(days[d]) != null);
    axis = [[10, "10"], [5, "5"], [0, "0"]];
    legend = [[t("Average"), <i key="m" style={{ width: 16, borderTop: "3px solid var(--ink)" }} />], [t("Up to the worst moment"), <i key="b" className="sw" style={{ background: "var(--accent)", opacity: 0.35 }} />],
      ...(marks.some(Boolean) ? [[t("Panic attack"), <i key="p" className="sw" style={{ borderRadius: 999, background: "var(--warn)" }} />] as [string, JSX.Element]] : [])];
    readOut = (i) => {
      const x = a[i], p = days[dates[i]]?.panics?.length ?? 0;
      return [x.peak == null ? t("anxiety not logged") : x.avg != null ? t("average {a}, worst {p}", { a: Math.round(x.avg * 10) / 10, p: x.peak }) : `${t("worst")} ${x.peak}`, p ? t(p === 1 ? "{n} panic attack logged" : "{n} panic attacks logged", { n: p }) : ""].filter(Boolean).join(" · ");
    };
  } else {
    lo = 0; hi = 12;
    main = dates.map((d) => { const m = sleepMinutes(days[d]); return m == null ? null : m / 60; });
    const naps = dates.map((d, i) => (main[i] == null ? null : main[i]! + (days[d]?.naps ?? []).reduce((x, y) => x + y, 0) / 60));
    if (naps.some((v, i) => v != null && v !== main[i])) band = { lo: main, hi: naps };
    ref = usualSleep(days, end).hours;
    axis = [[12, "12 h"], [8, "8 h"], [4, "4 h"], [0, "0"]];
    legend = [[t("Night sleep"), <i key="m" style={{ width: 16, borderTop: "3px solid var(--ink)" }} />],
      ...(band ? [[t("With naps"), <i key="b" className="sw" style={{ background: "var(--accent)", opacity: 0.35 }} />] as [string, JSX.Element]] : []),
      ...(ref != null ? [[t("Your usual"), <i key="u" style={{ width: 16, borderTop: "2px dashed var(--muted)" }} />] as [string, JSX.Element]] : [])];
    readOut = (i) => { const r = days[dates[i]]; const m = sleepMinutes(r); return m == null ? t("sleep not logged") : `${hm(m)}${r?.bed && r?.wake ? ` · ${r.bed} → ${r.wake}` : ""}`; };
  }

  const y = (v: number) => TOP + ((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * plotH;
  const mainRuns = runs(xs, main, y);
  const secondRuns = second ? runs(xs, second, y) : [];
  const bandRuns: [Pt[], Pt[]][] = band ? runs(xs, band.lo.map((v, i) => (v != null && band!.hi[i] != null ? v : null)), y).map((r) => {
    const his = r.map((p) => ({ x: p.x, y: y(band!.hi[xs.indexOf(p.x)]!) }));
    return [r, his];
  }) : [];
  const gradient = cur === "mood"
    ? [["0%", "var(--high)", 0.38], ["50%", "var(--card)", 0], ["100%", "var(--low)", 0.38]]
    : cur === "anxiety" ? [["0%", "var(--warn)", 0.34], ["100%", "var(--tint)", 0.15]] : [["0%", "var(--tint)", 0.1], ["100%", "var(--accent)", 0.28]];
  const logged = main.filter((v) => v != null).length;

  return (
    <section className="card pad col summary-wave" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline" }}>
        <h2>{t("Summary")}</h2>
        <span className="s13 muted">{t("{n} of {m} days logged", { n: logged, m: n })}</span>
      </div>
      {tabs.length > 1 && (
        <div className="seg" role="tablist" style={{ gridTemplateColumns: `repeat(${tabs.length},minmax(0,1fr))` }}>
          {tabs.map((k) => <button key={k} role="tab" aria-pressed={k === cur} onClick={() => { setTab(k); setSel(null); }}>{t(k === "mood" ? "Mood" : k === "anxiety" ? "Anxiety" : "Sleep")}</button>)}
        </div>
      )}
      <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "1px solid var(--border)" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t("Summary chart, one column per day")} style={{ display: "block" }}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" x2="0" y1="0" y2="1">
              {gradient.map(([o, c, op]) => <stop key={o as string} offset={o as string} style={{ stopColor: c as string, stopOpacity: op as number }} />)}
            </linearGradient>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="var(--card)" />
          <rect x="0" y="0" width={W} height={H} fill={`url(#g${gid})`} />
          {dates.map((d, i) => i > 0 && <line key={d} x1={col * i} x2={col * i} y1="0" y2={H} stroke="var(--ink)" strokeOpacity={0.07} />)}
          {axis.map(([v]) => <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="var(--ink)" strokeOpacity={0.28} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="0.1 7" />)}
          {mid != null && <line x1="0" x2={W} y1={y(mid)} y2={y(mid)} stroke="var(--ink)" strokeOpacity={0.25} />}
          {ref != null && <line x1="0" x2={W} y1={y(ref)} y2={y(ref)} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 4" />}
          {bandRuns.map(([l, h], i) => l.length > 1
            ? <path key={i} d={bandPath(l, h)} fill="var(--accent)" fillOpacity={0.3} />
            : <line key={i} x1={l[0].x} x2={l[0].x} y1={l[0].y} y2={h[0].y} stroke="var(--accent)" strokeOpacity={0.45} strokeWidth={Math.min(10, col * 0.5)} strokeLinecap="round" />)}
          {secondRuns.map((r, i) => r.length > 1 ? <path key={i} d={monotonePath(r)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" /> : <circle key={i} cx={r[0].x} cy={r[0].y} r={3} fill="var(--accent)" />)}
          {mainRuns.map((r, i) => r.length > 1
            ? <path key={i} d={monotonePath(r)} fill="none" stroke="var(--ink)" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            : <circle key={i} cx={r[0].x} cy={r[0].y} r={4} fill="var(--ink)" stroke="var(--card)" strokeWidth={2} />)}
          {n <= 14 && main.map((v, i) => v != null && <circle key={i} cx={xs[i]} cy={y(v)} r={sel === i ? 5 : 2.6} fill="var(--ink)" stroke="var(--card)" strokeWidth={sel === i ? 2 : 1} />)}
          {marks.map((m, i) => m && <circle key={`p${i}`} cx={xs[i]} cy={7} r={Math.min(4.5, col / 3)} fill="var(--warn)" stroke="var(--card)" strokeWidth={1.5} />)}
          {sel != null && <line x1={xs[sel]} x2={xs[sel]} y1="0" y2={H} stroke="var(--ink)" strokeOpacity={0.35} />}
          {dates.map((d, i) => <rect key={`h${d}`} x={col * i} y="0" width={col} height={H} fill="transparent" style={{ cursor: "pointer" }} onClick={() => setSel(sel === i ? null : i)}><title>{fmtDate(d, { weekday: "short", day: "numeric", month: "short" })}</title></rect>)}
        </svg>
        <div style={{ position: "absolute", left: 6, top: 0, bottom: 0, pointerEvents: "none" }}>
          {axis.map(([v, l]) => <span key={v} className="small" style={{ position: "absolute", top: `${(y(v) / H) * 100}%`, transform: "translateY(-50%)", color: "var(--ink)", opacity: 0.6, whiteSpace: "nowrap" }}>{l}</span>)}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${n},minmax(0,1fr))`, textAlign: "center" }} className="small muted">
        {dates.map((d, i) => <span key={d} style={{ fontWeight: sel === i || d === end ? 700 : 400, color: sel === i ? "var(--ink)" : undefined }}>{n <= 7 ? fmtDate(d, { weekday: "short" }) : n <= 14 ? weekdayLetter(d) : i % 5 === 0 || i === n - 1 ? fmtDate(d, { day: "numeric" }) : ""}</span>)}
      </div>
      <div className="s13" style={{ minHeight: 20 }}>{sel != null ? <><strong>{fmtDate(dates[sel], { weekday: "short", day: "numeric", month: "short" })}</strong> · {readOut(sel)}</> : <span className="muted">{t("Tap a day to see its values.")}</span>}</div>
      <div className="legend">{legend.map(([l, s]) => <span key={l}>{s}{l}</span>)}</div>
    </section>
  );
}
