/**
 * Summary at the top of Charts: smooth curves over a soft gradient, one column per day.
 * Tabs follow the profile: Mood (bipolar) and Anxiety. Tap a day to read its values.
 *
 * Mood shows the two sides separately, as the life chart does: "up" grows above the line, "down" below it, each on the
 * 0–4 scale of how much it got in the way. A mixed day therefore shows both, instead of cancelling out to "none".
 * Underneath, on the same days: sleep (and coffee for anxiety), so they can be read side by side.
 * Curves are monotone (no invented peaks) and break where a day wasn't logged. One plain sentence sums up the period.
 */
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { dayAnxiety } from "../../../domain/anxiety";
import { LC_LEVELS, LC_MAX } from "../../../domain/bipolar";
import { bandPath, monotonePath, runs } from "../../../domain/curve";
import type { Pt } from "../../../domain/curve";
import { fmtDate, weekdayLetter } from "../../../domain/dates";
import { dayLC, isMixedLC } from "../../../domain/mood";
import { sleepMinutes } from "../../../domain/rules";
import { isShortNight, mean, usualSleep } from "../../../domain/stats";
import { t } from "../../../i18n";
import { useExpand } from "../viewer/Expandable";
import type { Days } from "./layout";
import { OpenFull } from "./OpenFull";

export type SummaryTab = "mood" | "anxiety";
const W = 320, H = 190, TOP = 14, BOT = 10;
/** One label per life chart level on each side (1 mild … 4 severe), arrows saying which side, so no word appears twice without one. */
const moodAxis = (): [number, string][] => {
  const word = (l: number) => t(LC_LEVELS[l].word).toLowerCase();
  const levels = Array.from({ length: LC_MAX }, (_, i) => LC_MAX - i); // 4, 3, 2, 1
  return [...levels.map((l) => [l, `↑ ${word(l)}`] as [number, string]), [0, t("none")], ...levels.reverse().map((l) => [-l, `↓ ${word(l)}`] as [number, string])];
};
const dash = (c: string, w = 3) => <i style={{ width: 16, borderTop: `${w}px solid ${c}` }} />;
const fill = (c: string, o = 1) => <i className="sw" style={{ background: c, opacity: o }} />;

export function SummaryWave({ dates, days, tabs, end, coffee }: { dates: string[]; days: Days; tabs: SummaryTab[]; end: string; coffee: boolean }) {
  const [tab, setTab] = useState<SummaryTab>(tabs[0]);
  const [sel, setSel] = useState<number | null>(null);
  const { expanded, open } = useExpand();
  const gid = useId().replace(/:/g, "");
  const cur = tabs.includes(tab) ? tab : tabs[0];
  const n = dates.length, col = W / n;
  const xs = dates.map((_, i) => col * i + col / 2);
  const plotH = H - TOP - BOT;
  const day = (d: string) => fmtDate(d, { weekday: "short", day: "numeric", month: "short" });

  const lc = dates.map((d) => dayLC(days[d]));
  const a = dates.map((d) => dayAnxiety(days[d]));
  const panics = dates.map((d) => days[d]?.panics?.length ?? 0);

  // Vertical range of the main plot.
  const lo = cur === "mood" ? -LC_MAX : 0, hi = cur === "mood" ? LC_MAX : 10;
  const y = (v: number) => TOP + ((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * plotH;
  const axis: [number, string][] = cur === "mood"
    ? moodAxis()
    : [[10, "10"], [5, "5"], [0, "0"]];

  // What each tab draws.
  const upRuns = runs(xs, lc.map((x) => (x ? x.up : null)), y);
  const downRuns = runs(xs, lc.map((x) => (x ? -x.down : null)), y);
  const avg = a.map((x) => x.avg ?? x.peak), peak = a.map((x) => x.peak);
  const avgRuns = runs(xs, avg, y);
  const bandRuns: [Pt[], Pt[]][] = runs(xs, a.map((x) => (x.peak != null && x.avg != null ? x.avg : null)), y).map((r) => [r, r.map((p) => ({ x: p.x, y: y(peak[xs.indexOf(p.x)]!) }))]);
  const zeroY = y(0);
  const area = (r: Pt[]) => `${monotonePath(r)} L${r[r.length - 1].x},${zeroY} L${r[0].x},${zeroY} Z`;

  // Same-day strips under the main plot.
  const usual = usualSleep(days, end);
  const sleepH = dates.map((d) => { const m = sleepMinutes(days[d]); return m == null ? null : m / 60; });
  const cups = dates.map((d) => days[d]?.coffee ?? null);
  const sleepAvg = mean(sleepH.filter((v): v is number => v != null));
  const strips: { key: string; title: string; vals: (number | null)[]; max: number; warn?: (v: number) => boolean; ref?: number | null }[] = [
    { key: "sleep", title: t("Sleep, hours a night") + (sleepAvg != null ? ` · ${t("avg")} ${sleepAvg.toFixed(1)} h` : ""), vals: sleepH, max: 12, ref: usual.nights >= 7 ? usual.hours : null, warn: (v) => isShortNight(v, usual) },
    ...(cur === "anxiety" && coffee ? [{ key: "coffee", title: t("Coffee, cups a day"), vals: cups, max: 6 }] : []),
  ];

  // The tapped day, and one plain sentence for the whole period.
  const readOut = (i: number): string => {
    if (cur === "mood") {
      const x = lc[i], e = days[dates[i]]?.energy;
      return [x ? `${t("down")} ${t(LC_LEVELS[x.down].word).toLowerCase()}, ${t("up")} ${t(LC_LEVELS[x.up].word).toLowerCase()}${isMixedLC(x) ? ` (${t("mixed")})` : ""}` : t("mood not logged"), e != null ? `${t("energy")} ${e > 0 ? "+" : ""}${e}` : ""].filter(Boolean).join(" · ");
    }
    const x = a[i], p = panics[i];
    return [x.peak == null ? t("anxiety not logged") : x.avg != null ? t("average {a}, worst {p}", { a: Math.round(x.avg * 10) / 10, p: x.peak }) : `${t("worst")} ${x.peak}`, p ? t(p === 1 ? "{n} panic attack logged" : "{n} panic attacks logged", { n: p }) : ""].filter(Boolean).join(" · ");
  };
  const rated = lc.filter((x) => x != null) as { down: number; up: number }[];
  const upDays = rated.filter((x) => x.up > 0 && !x.down).length, downDays = rated.filter((x) => x.down > 0 && !x.up).length;
  const mixedDays = rated.filter(isMixedLC).length, steadyDays = rated.filter((x) => !x.up && !x.down).length;
  const anxVals = avg.filter((v): v is number => v != null);
  const worstI = peak.reduce<number>((b, v, i) => (v != null && (b < 0 || v > peak[b]!) ? i : b), -1);
  const panicTotal = panics.reduce((s, v) => s + v, 0);
  const summary = cur === "mood"
    ? (rated.length ? t("{n} days rated: {u} up, {d} down, {m} mixed, {s} steady.", { n: rated.length, u: upDays, d: downDays, m: mixedDays, s: steadyDays }) : t("No mood rated in this period yet."))
    : (anxVals.length ? t("Average {a} out of 10, highest {p} on {day}.", { a: mean(anxVals)!.toFixed(1), p: peak[worstI]!, day: day(dates[worstI]) }) + (panicTotal ? ` ${t(panicTotal === 1 ? "{n} panic attack." : "{n} panic attacks.", { n: panicTotal })}` : "") : t("No anxiety rated in this period yet."));
  const logged = (cur === "mood" ? rated.length : anxVals.length);

  const gradient = cur === "mood"
    ? [["0%", "var(--high)", 0.3], ["50%", "var(--card)", 0], ["100%", "var(--low)", 0.3]]
    : [["0%", "var(--warn)", 0.3], ["100%", "var(--tint)", 0.12]];
  const legend: [string, ReactNode][] = cur === "mood"
    ? [[t("Up"), fill("var(--high)", 0.7)], [t("Down"), fill("var(--low)", 0.7)], ...(mixedDays ? [[t("Up and down the same day"), <i key="x" className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />] as [string, ReactNode]] : [])]
    : [[t("Average"), dash("var(--ink)")], [t("Up to the worst moment"), fill("var(--accent)", 0.35)], ...(panicTotal ? [[t("Panic attack"), <i key="p" className="sw" style={{ borderRadius: 999, background: "var(--warn)" }} />] as [string, ReactNode]] : [])];

  return (
    <section className="card pad col summary-wave" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline" }}>
        <h2>{t("Summary")}</h2>
        <span className="s13 muted">{t("{n} of {m} days logged", { n: logged, m: n })}</span>
      </div>
      {tabs.length > 1 && (
        <div className="seg" role="tablist" style={{ gridTemplateColumns: `repeat(${tabs.length},minmax(0,1fr))` }}>
          {tabs.map((k) => <button key={k} role="tab" aria-pressed={k === cur} onClick={() => { setTab(k); setSel(null); }}>{t(k === "mood" ? "Mood" : "Anxiety")}</button>)}
        </div>
      )}
      <p className="s13" style={{ fontWeight: 600 }}>{summary}</p>
      <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "1px solid var(--border)" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={cur === "mood" ? t("Mood summary: up above the line, down below, one column per day") : t("Anxiety summary, one column per day")} style={{ display: "block" }}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" x2="0" y1="0" y2="1">
              {gradient.map(([o, c, op]) => <stop key={o as string} offset={o as string} style={{ stopColor: c as string, stopOpacity: op as number }} />)}
            </linearGradient>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="var(--card)" />
          <rect x="0" y="0" width={W} height={H} fill={`url(#g${gid})`} />
          {dates.map((d, i) => i > 0 && <line key={d} x1={col * i} x2={col * i} y1="0" y2={H} stroke="var(--ink)" strokeOpacity={0.07} />)}
          {axis.map(([v]) => <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="var(--ink)" strokeOpacity={0.28} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="0.1 7" />)}
          {cur === "mood" && <>
            <line x1="0" x2={W} y1={zeroY} y2={zeroY} stroke="var(--ink)" strokeOpacity={0.3} />
            {upRuns.map((r, i) => r.length > 1
              ? <g key={`u${i}`}><path d={area(r)} fill="var(--high)" fillOpacity={0.35} /><path d={monotonePath(r)} fill="none" stroke="var(--high)" strokeWidth={2.4} strokeLinecap="round" /></g>
              : <line key={`u${i}`} x1={r[0].x} x2={r[0].x} y1={zeroY} y2={r[0].y} stroke="var(--high)" strokeWidth={Math.min(10, col * 0.5)} strokeLinecap="round" />)}
            {downRuns.map((r, i) => r.length > 1
              ? <g key={`d${i}`}><path d={area(r)} fill="var(--low)" fillOpacity={0.35} /><path d={monotonePath(r)} fill="none" stroke="var(--low)" strokeWidth={2.4} strokeLinecap="round" /></g>
              : <line key={`d${i}`} x1={r[0].x} x2={r[0].x} y1={zeroY} y2={r[0].y} stroke="var(--low)" strokeWidth={Math.min(10, col * 0.5)} strokeLinecap="round" />)}
            {lc.map((x, i) => isMixedLC(x) && <circle key={`m${i}`} cx={xs[i]} cy={zeroY} r={Math.min(5, col / 3)} fill="var(--card)" stroke="var(--warn)" strokeWidth={2} />)}
          </>}
          {cur === "anxiety" && <>
            {bandRuns.map(([l, h], i) => l.length > 1
              ? <path key={i} d={bandPath(l, h)} fill="var(--accent)" fillOpacity={0.3} />
              : <line key={i} x1={l[0].x} x2={l[0].x} y1={l[0].y} y2={h[0].y} stroke="var(--accent)" strokeOpacity={0.45} strokeWidth={Math.min(10, col * 0.5)} strokeLinecap="round" />)}
            {avgRuns.map((r, i) => r.length > 1
              ? <path key={i} d={monotonePath(r)} fill="none" stroke="var(--ink)" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              : <circle key={i} cx={r[0].x} cy={r[0].y} r={4} fill="var(--ink)" stroke="var(--card)" strokeWidth={2} />)}
            {n <= 14 && avg.map((v, i) => v != null && <circle key={i} cx={xs[i]} cy={y(v)} r={sel === i ? 5 : 2.6} fill="var(--ink)" stroke="var(--card)" strokeWidth={sel === i ? 2 : 1} />)}
            {panics.map((p, i) => p > 0 && <circle key={`p${i}`} cx={xs[i]} cy={7} r={Math.min(4.5, col / 3)} fill="var(--warn)" stroke="var(--card)" strokeWidth={1.5} />)}
          </>}
          {sel != null && <line x1={xs[sel]} x2={xs[sel]} y1="0" y2={H} stroke="var(--ink)" strokeOpacity={0.35} />}
          {dates.map((d, i) => <rect key={`h${d}`} x={col * i} y="0" width={col} height={H} fill="transparent" style={{ cursor: "pointer" }} onClick={() => setSel(sel === i ? null : i)}><title>{day(d)}</title></rect>)}
        </svg>
        <div style={{ position: "absolute", left: 6, top: 0, bottom: 0, pointerEvents: "none" }}>
          {axis.map(([v, l]) => <span key={`${v}${l}`} className="small" style={{ position: "absolute", top: `${(y(v) / H) * 100}%`, transform: `translateY(${v === hi ? "0" : v === lo ? "-100%" : "-50%"})`, color: "var(--ink)", opacity: 0.6, whiteSpace: "nowrap" }}>{l}</span>)}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${n},minmax(0,1fr))`, textAlign: "center" }} className="small muted">
        {dates.map((d, i) => <span key={d} style={{ fontWeight: sel === i || d === end ? 700 : 400, color: sel === i ? "var(--ink)" : undefined }}>{n <= 7 ? fmtDate(d, { weekday: "short" }) : n <= 14 ? weekdayLetter(d) : i % 5 === 0 || i === n - 1 ? fmtDate(d, { day: "numeric" }) : ""}</span>)}
      </div>
      {strips.map((s) => (
        <div key={s.key} className="col" style={{ gap: 4 }}>
          <span className="small muted">{s.title}{s.ref != null ? ` · ${t("dashed = your usual")} ${s.ref.toFixed(1)} h` : ""}{s.warn && s.vals.some((v) => v != null && s.warn!(v)) ? ` · ${t("warm bars = 2 h+ under your usual")}` : ""}</span>
          <svg viewBox={`0 0 ${W} 44`} width="100%" role="img" aria-label={s.title} style={{ display: "block", background: "var(--field)", borderRadius: 10 }}>
            {s.ref != null && <line x1="0" x2={W} y1={42 - (s.ref / s.max) * 40} y2={42 - (s.ref / s.max) * 40} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 4" />}
            {s.vals.map((v, i) => v == null ? null : <rect key={i} x={xs[i] - Math.max(2, col * 0.3)} y={42 - Math.min(40, (v / s.max) * 40)} width={Math.max(4, col * 0.6)} height={Math.max(2, Math.min(40, (v / s.max) * 40))} rx={2} fill={s.warn?.(v) ? "var(--warn)" : sel === i ? "var(--accent)" : "var(--bar)"} />)}
            {sel != null && <line x1={xs[sel]} x2={xs[sel]} y1="0" y2="44" stroke="var(--ink)" strokeOpacity={0.35} />}
          </svg>
        </div>
      ))}
      <div className="s13" style={{ minHeight: 20 }}>{sel != null ? <><strong>{day(dates[sel])}</strong> · {readOut(sel)}{sleepH[sel] != null ? ` · ${t("slept")} ${sleepH[sel]!.toFixed(1)} h` : ""}</> : <span className="muted">{t("Tap a day to see its values.")}</span>}</div>
      <div className="legend">{legend.map(([l, s]) => <span key={l}>{s}{l}</span>)}</div>
      {!expanded && open && <OpenFull onOpen={open} />}
    </section>
  );
}
