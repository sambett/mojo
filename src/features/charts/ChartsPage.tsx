import { useState } from "react";
import { fmtDate, today, toMinutes, weekdayLetter } from "../../domain/dates";
import { decimalSep, formatNumber, waterLitres } from "../../domain/excel";
import { signed, sleepMinutes } from "../../domain/rules";
import { isShortNight, lastDates, mean, usualSleep } from "../../domain/stats";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import type { ChartKind } from "../../domain/series";
import { ChartViewer } from "./ChartViewer";

const W = 320;

export function ChartsPage() {
  const { data } = useMojo();
  const [n, setN] = useState(14);
  const [view, setView] = useState<ChartKind | null>(null);
  if (view) return <ChartViewer kind={view} onClose={() => setView(null)} />;
  const end = today();
  const dates = lastDates(end, n);
  const has = dates.some((d) => data.days[d]);
  return (
    <>
      <PageHeader title="Charts" />
      <p className="s13 muted">Everything here comes from what you log in Mojo on this phone.</p>
      <div className="seg" role="group" aria-label="Period">
        {[7, 14, 30].map((p) => <button key={p} aria-pressed={p === n} onClick={() => setN(p)}>{p} days</button>)}
      </div>
      {!has ? <div className="empty">No days logged in this period yet. Charts appear as you log.</div> : (
        <>
          <MoodChart dates={dates} days={data.days} onOpen={() => setView("mood")} />
          <SleepChart dates={dates} days={data.days} end={end} onOpen={() => setView("sleep")} />
          <SleepWindow days={data.days} end={end} onOpen={() => setView("window")} />
          <WaterPee days={data.days} end={end} onOpen={setView} />
          <Doses days={data.days} end={end} onOpen={() => setView("doses")} />
          <div className="grid2">
            <Tile title="Coffee" unit=" cups" max={6} vals={lastDates(end, 7).map((d) => data.days[d]?.coffee ?? null)} onOpen={() => setView("coffee")} />
            <Tile title="Screen time" unit=" h" max={10} vals={lastDates(end, 7).map((d) => data.days[d]?.screen ?? null)} onOpen={() => setView("screen")} />
          </div>
          <p className="small muted">These charts are for you to notice patterns, not to judge a day. Share anything that worries you with your psychiatrist.</p>
        </>
      )}
    </>
  );
}

type Days = Record<string, DayRecord>;
const barW = (n: number) => { const gap = n > 14 ? 2 : 4; return { gap, bw: (W - gap * (n - 1)) / n }; };

function MoodChart({ dates, days, onOpen }: { dates: string[]; days: Days; onOpen: () => void }) {
  const { gap, bw } = barW(dates.length);
  const vals = dates.map((d) => days[d]?.mood).filter((m): m is number => m != null);
  const avg = mean(vals);
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>Mood</h2><span className="s13 muted">{avg == null ? "not logged yet" : "avg " + signed(+avg.toFixed(1))}</span></div>
      <svg viewBox={`0 0 ${W} 120`} width="100%" role="img" aria-label="Daily mood from minus 5 to plus 5">
        <line x1="0" x2={W} y1="60" y2="60" stroke="var(--border)" />
        {dates.map((d, i) => {
          const m = days[d]?.mood;
          if (m == null) return null;
          const x = i * (bw + gap), h = Math.abs(m) * 11;
          return m === 0
            ? <rect key={d} x={x} y={58} width={bw} height={4} rx={2} fill="var(--muted)" />
            : <rect key={d} x={x} y={m > 0 ? 60 - h : 60} width={bw} height={h} rx={2} fill={m > 0 ? "var(--high)" : "var(--low)"} />;
        })}
      </svg>
      <div className="between small muted"><span>+5 high</span><span>0 stable</span><span>−5 low</span></div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}

function SleepChart({ dates, days, end, onOpen }: { dates: string[]; days: Days; end: string; onOpen: () => void }) {
  const { gap, bw } = barW(dates.length);
  const usual = usualSleep(days, end);
  const hrs = dates.map((d) => sleepMinutes(days[d])).filter((m): m is number => m != null).map((m) => m / 60);
  const y = (h: number) => 140 - Math.min(140, (h / 10) * 140);
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>Sleep per night</h2><span className="s13 muted">{hrs.length ? `avg ${mean(hrs)!.toFixed(1)} h` : "–"}</span></div>
      <svg viewBox={`0 0 ${W} 142`} width="100%" role="img" aria-label="Hours of sleep per night">
        <line x1="0" x2={W} y1="141" y2="141" stroke="var(--border)" />
        {dates.map((d, i) => {
          const m = sleepMinutes(days[d]);
          if (m == null) return null;
          const h = m / 60;
          const fill = isShortNight(h, usual) ? "var(--warn)" : d === end ? "var(--accent)" : "var(--bar)";
          return <rect key={d} x={i * (bw + gap)} y={y(h)} width={bw} height={140 - y(h)} rx={3} fill={fill} />;
        })}
        {usual.hours != null && <line x1="0" x2={W} y1={y(usual.hours)} y2={y(usual.hours)} stroke="var(--muted)" strokeWidth={2} strokeDasharray="4 4" opacity={0.6} />}
      </svg>
      <div className="between small muted"><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>Today</span></div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--bar)" }} />Night</span>
        <span><i className="sw" style={{ background: "var(--warn)" }} />2 h+ under your usual</span>
        <span><i style={{ width: 14, borderTop: "2px dashed var(--muted)" }} />Your usual (4-week average)</span>
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}

function SleepWindow({ days, end, onOpen }: { days: Days; end: string; onOpen: () => void }) {
  return (
    <section className="card pad col" style={{ gap: 8 }}>
      <div className="col"><h2>Bed and wake times</h2><span className="small muted">Last 7 nights. Bars lining up means a steady rhythm.</span></div>
      <div className="between small muted" style={{ paddingLeft: 34 }}><span>20:00</span><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span></div>
      {lastDates(end, 7).map((d) => {
        const r = days[d];
        let bar = null;
        if (r?.bed && r?.wake) {
          const b = toMinutes(r.bed) / 60, w = toMinutes(r.wake) / 60;
          let st = (b < 12 ? b + 24 : b) - 20, en = (w < 12 ? w + 24 : w) - 20;
          if (en < st) en += 24;
          st = Math.max(0, st); en = Math.min(16, en);
          bar = <div style={{ position: "absolute", top: 3, bottom: 3, left: `${(st / 16) * 100}%`, width: `${((en - st) / 16) * 100}%`, borderRadius: 6, background: d === end ? "var(--accent)" : "var(--bar)" }} />;
        }
        return (
          <div key={d} className="row" style={{ gap: 8 }}>
            <span className="small muted" style={{ width: 26 }}>{weekdayLetter(d)}</span>
            <div style={{ position: "relative", flex: 1, height: 18, borderRadius: 9, background: "var(--field)" }}>{bar}</div>
          </div>
        );
      })}
      <OpenFull onOpen={onOpen} />
    </section>
  );
}

function WaterPee({ days, end, onOpen }: { days: Days; end: string; onOpen: (k: ChartKind) => void }) {
  const { data } = useMojo();
  const sep = decimalSep(data.settings);
  const d7 = lastDates(end, 7);
  const water = d7.map((d) => (days[d]?.glasses ? waterLitres(days[d].glasses!, data.settings.glassMl) : 0));
  const peeDays = d7.filter((d) => days[d]?.pees != null);
  const wAvg = mean(water.filter((v) => v > 0));
  const pAvg = mean(peeDays.map((d) => days[d].pees!));
  const nAvg = mean(peeDays.map((d) => days[d].nightPees ?? 0));
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <h2>Water and peeing</h2>
      <div className="between s13"><strong>Water</strong><span className="muted">{wAvg == null ? "–" : `avg ${formatNumber(wAvg, sep)} L a day`}</span></div>
      <svg viewBox="0 0 324 64" width="100%" role="img" aria-label="Water in litres, last 7 days">
        {water.map((L, i) => { const h = Math.min(64, (L / 3) * 64); return <rect key={i} x={i * 46 + 2} y={64 - h} width={40} height={h} rx={4} fill={i === 6 ? "var(--accent)" : "var(--bar)"} />; })}
      </svg>
      <div className="between s13" style={{ paddingTop: 6, borderTop: "1px solid var(--divider)" }}>
        <strong>Times peed</strong><span className="muted">{pAvg == null ? "–" : `avg ${pAvg.toFixed(1)} a day · ${nAvg!.toFixed(1)} at night`}</span>
      </div>
      <svg viewBox="0 0 324 64" width="100%" role="img" aria-label="Times peed per day, darker part at night">
        {d7.map((d, i) => {
          const tot = days[d]?.pees ?? 0, night = days[d]?.nightPees ?? 0;
          const dh = Math.min(64, ((tot - night) / 12) * 64), nh = Math.min(64, (night / 12) * 64);
          return (<g key={d}><rect x={i * 46 + 2} y={64 - nh - dh} width={40} height={dh} rx={4} fill="var(--bar-off)" /><rect x={i * 46 + 2} y={64 - nh} width={40} height={nh} fill="var(--muted)" /></g>);
        })}
      </svg>
      <div className="row small muted" style={{ justifyContent: "space-between" }}>{d7.map((d) => <span key={d} style={{ width: 40, textAlign: "center" }}>{weekdayLetter(d)}</span>)}</div>
      <div className="row" style={{ justifyContent: "flex-end", gap: 14 }}><OpenFull onOpen={() => onOpen("water")} label="Water full screen" /><OpenFull onOpen={() => onOpen("pees")} label="Peeing full screen" /></div>
    </section>
  );
}

function Doses({ days, end, onOpen }: { days: Days; end: string; onOpen: () => void }) {
  const d7 = lastDates(end, 7);
  let on = 0, late = 0, miss = 0;
  const rows = (["am", "pm"] as const).map((k) => (
    <div key={k} className="row" style={{ gap: 10 }}>
      <span style={{ width: 64, fontSize: 13, fontWeight: 600 }}>{k === "am" ? "Morning" : "Evening"}</span>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, justifyItems: "center" }}>
        {d7.map((d) => {
          const st = days[d]?.[k === "am" ? "amStatus" : "pmStatus"];
          if (st === "Taken") { on++; return <span key={d} title="On time" style={{ width: 16, height: 16, borderRadius: 999, background: "var(--accent)" }} />; }
          if (st === "Late") { late++; return <span key={d} title="Late" style={{ width: 14, height: 14, borderRadius: 999, border: "2px solid var(--warn)" }} />; }
          if (st === "Missed") { miss++; return <span key={d} title="Missed" style={{ fontWeight: 700, color: "var(--warn)" }}>×</span>; }
          return <span key={d} title="No entry" style={{ width: 6, height: 6, borderRadius: 999, background: "var(--border)" }} />;
        })}
      </div>
    </div>
  ));
  const tot = on + late + miss;
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>Doses</h2><span className="s13 muted">{tot ? `${on} of ${tot} on time${late ? ` · ${late} late` : ""}${miss ? ` · ${miss} missed` : ""}` : "last 7 days"}</span></div>
      {rows}
      <div className="row small muted" style={{ paddingLeft: 74, justifyContent: "space-between" }}>{d7.map((d) => <span key={d}>{weekdayLetter(d)}</span>)}</div>
      <div className="legend">
        <span><i className="sw" style={{ borderRadius: 999, background: "var(--accent)" }} />On time</span>
        <span><i className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />Late</span>
        <span><b style={{ color: "var(--warn)" }}>×</b>Missed</span>
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}

function Tile({ title, vals, max, unit, onOpen }: { title: string; vals: (number | null)[]; max: number; unit: string; onOpen: () => void }) {
  const avg = mean(vals.filter((v): v is number => v != null));
  return (
    <section className="card pad col" style={{ gap: 6 }}>
      <span className="s13 muted">{title}</span>
      <span className="num" style={{ fontSize: 24, fontWeight: 600 }}>{avg == null ? "–" : avg.toFixed(1) + unit}</span>
      <span className="small muted">a day, last 7 days</span>
      <div className="row" style={{ alignItems: "flex-end", gap: 4, height: 30 }}>
        {vals.map((v, i) => <div key={i} style={{ flex: 1, height: Math.max(3, Math.round(((v ?? 0) / max) * 30)), borderRadius: 3, background: i === 6 ? "var(--accent)" : "var(--bar-off)" }} />)}
      </div>
      <OpenFull onOpen={onOpen} label="Full screen" />
    </section>
  );
}

function OpenFull({ onOpen, label = "Open full screen" }: { onOpen: () => void; label?: string }) {
  return (
    <button className="link" onClick={onOpen} style={{ alignSelf: "flex-end", display: "flex", alignItems: "center", gap: 6 }}>
      {label} <Icon.expand />
    </button>
  );
}
