/**
 * One chart, full screen. Every day (or week, in Year zoom) keeps a fixed width, so bars never shrink:
 * the whole history is one long strip that opens at today and scrolls back in time.
 */
import { scheduleOf } from "../../domain/schedule";
import { LC_LEVELS, LC_MAX } from "../../domain/bipolar";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fmtDate, fromMinutes, today } from "../../domain/dates";
import { t } from "../../i18n";

/** Hours after 20:00 back to a clock time. */
const clock = (h: number) => fromMinutes(Math.round((h + 20) * 60));
import { buckets, valueOf } from "../../domain/series";
import type { Bucket, ChartKind, Zoom } from "../../domain/series";
import { isShortNight, usualSleep } from "../../domain/stats";
import { diffDays } from "../../domain/dates";
import { buildHistory } from "../../domain/medications";
import { bandsIn, changesByDate } from "../../domain/timeline";
import { ChangeLines, MED_ROW, MedRows } from "../../ui/MedBand";
import { decimalSep, formatNumber } from "../../domain/excel";
import { useMojo } from "../../state/store";
import { Icon } from "../../ui/Icons";

const TITLES: Record<ChartKind, string> = {
  mood: "Mood", sleep: "Sleep per night", window: "Bed and wake times", water: "Water", pees: "Times peed",
  doses: "Doses", coffee: "Coffee", screen: "Screen time",
};
const SLOT: Record<Zoom, number> = { week: 44, month: 16, year: 22 };
const AXIS: Record<ChartKind, { min: number; max: number; ticks: number[]; fmt: (v: number) => string }> = {
  mood: { min: -LC_MAX, max: LC_MAX, ticks: [LC_MAX, 2, 0, -2, -LC_MAX], fmt: (v) => (v === 0 ? t("none") : `${v > 0 ? t("Up") : t("Down")} ${Math.abs(v)}`) },
  sleep: { min: 0, max: 12, ticks: [12, 8, 4, 0], fmt: (v) => `${v} h` },
  window: { min: 0, max: 16, ticks: [0, 4, 8, 12, 16], fmt: (v) => `${String((20 + v) % 24).padStart(2, "0")}:00` },
  water: { min: 0, max: 3, ticks: [3, 2, 1, 0], fmt: (v) => `${v} L` },
  pees: { min: 0, max: 14, ticks: [14, 10, 5, 0], fmt: (v) => `${v}` },
  doses: { min: 0, max: 1, ticks: [1, 0.5, 0], fmt: (v) => `${v * 100}%` },
  coffee: { min: 0, max: 6, ticks: [6, 3, 0], fmt: (v) => `${v}` },
  screen: { min: 0, max: 10, ticks: [10, 5, 0], fmt: (v) => `${v} h` },
};

/** Ask the phone to turn the chart sideways (works in the installed app on Android). */
export async function goLandscape(on: boolean): Promise<boolean> {
  try {
    const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (on) {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      await so.lock?.("landscape");
      return true;
    }
    so.unlock?.();
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch { /* not supported here: the user can still rotate the phone */ }
  return false;
}

export function ChartViewer({ kind, onClose }: { kind: ChartKind; onClose: () => void }) {
  const { data } = useMojo();
  const [zoom, setZoom] = useState<Zoom>("month");
  const [sel, setSel] = useState<number | null>(null);
  const [vh, setVh] = useState(window.innerHeight);
  const [landscape, setLandscape] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const end = today();
  const sep = decimalSep(data.settings);

  // Phone back button closes the chart instead of leaving the page.
  useEffect(() => {
    history.pushState({ mojoChart: true }, "");
    const onPop = () => onClose();
    window.addEventListener("popstate", onPop);
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("popstate", onPop); window.removeEventListener("resize", onResize); goLandscape(false); };
  }, [onClose]);

  const bs = useMemo(() => buckets(data.days, end, zoom), [data.days, end, zoom]);
  const sc = useMemo(() => scheduleOf(data.settings), [data.settings]);
  const vals = useMemo(() => bs.map((b) => valueOf(kind, b, data.days, data.settings.glassMl, sc)), [bs, kind, data.days, data.settings.glassMl, sc]);
  const slot = SLOT[zoom];
  // Mood: medication bars on top, on the same time axis.
  const bands = useMemo(() => (kind === "mood" && bs.length ? bandsIn(buildHistory(data.prescriptions, data.helped), bs[0].start, end) : []), [kind, bs, data.prescriptions, data.helped, end]);
  const medH = bands.length ? bands.length * MED_ROW + 8 : 0;
  const H = Math.max(170, vh - 250) + medH, padTop = 10 + medH, padBottom = 34;
  const plotH = H - padTop - padBottom;
  const ax = AXIS[kind];
  const y = (v: number) => padTop + (1 - (v - ax.min) / (ax.max - ax.min)) * plotH;
  const W = bs.length * slot + 12;
  const bwOf = Math.max(4, slot - (zoom === "week" ? 14 : 5));
  const bIdx = (d: string) => (bs.length ? Math.max(0, Math.min(bs.length - 1, Math.floor(diffDays(bs[0].start, d) / (zoom === "year" ? 7 : 1)))) : 0);
  const bLeft = (d: string) => bIdx(d) * slot + 6, bRight = (d: string) => bIdx(d) * slot + 6 + bwOf;
  const changeDates = kind === "mood" && bs.length ? changesByDate(data.prescriptions).map((c) => c.date).filter((d) => d > bs[0].start && d <= end) : [];

  // Open at today (right end), and stay there when the zoom changes.
  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth; setSel(null); }, [zoom, kind]);

  const label = (b: Bucket) => (zoom === "year"
    ? t("Week of {date}", { date: fmtDate(b.start, { day: "numeric", month: "short", year: "numeric" }) })
    : fmtDate(b.start, { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
  const info = (i: number): string => {
    const v = vals[i], avg = zoom === "year" ? t("average") + " " : "";
    if (v.v == null) return t("Nothing logged");
    switch (kind) {
      case "mood": {
        const dn = v.down ?? 0, up = v.up ?? 0, word = (x: number) => t(LC_LEVELS[Math.round(x)].word).toLowerCase();
        return zoom === "year" ? `${avg}${t("down")} ${dn.toFixed(1)} · ${t("up")} ${up.toFixed(1)}` : `${t("down")} ${dn} (${word(dn)}) · ${t("up")} ${up} (${word(up)})${dn >= 1 && up >= 1 ? ` · ${t("mixed")}` : ""}`;
      }
      case "sleep": return avg + t("{n} h of sleep", { n: v.v.toFixed(1) });
      case "window": return avg + t("bed {a} → up {b}", { a: clock(v.v), b: clock(v.v2!) });
      case "water": return avg + t("{l} L of water", { l: formatNumber(v.v, sep) });
      case "pees": return avg + t("peed {n} times, {m} at night", { n: v.v.toFixed(zoom === "year" ? 1 : 0), m: v.v2!.toFixed(zoom === "year" ? 1 : 0) });
      case "doses": return v.statuses ? `${t("Morning")}: ${v.statuses.am ? t(v.statuses.am) : "–"} · ${t("Evening")}: ${v.statuses.pm ? t(v.statuses.pm) : "–"}` : t("{p}% of doses on time", { p: Math.round(v.v * 100) });
      case "coffee": return avg + t("{n} cups of coffee", { n: v.v.toFixed(zoom === "year" ? 1 : 0) });
      case "screen": return avg + t("{n} h of screen time", { n: v.v.toFixed(1) });
    }
  };

  const toggleLandscape = async () => { const ok = await goLandscape(!landscape); setLandscape(ok); };

  return (
    <div className="viewer" role="dialog" aria-label={`${TITLES[kind]}, full screen`}>
      <header className="between" style={{ gap: 8 }}>
        <button className="iconbtn" onClick={() => history.back()} aria-label={t("Close full screen chart")}><Icon.x /></button>
        <h2 style={{ flex: 1, minWidth: 0 }}>{t(TITLES[kind])}</h2>
        <button className="iconbtn" onClick={toggleLandscape} aria-pressed={landscape} aria-label={t("Turn the chart sideways")}><Icon.rotate /></button>
      </header>
      <div className="seg" role="group" aria-label={t("Zoom")}>
        {(["week", "month", "year"] as Zoom[]).map((z) => <button key={z} aria-pressed={z === zoom} onClick={() => { setSel(null); setZoom(z); }}>{t(z === "week" ? "Week" : z === "month" ? "Month" : "Year (weekly)")}</button>)}
      </div>
      <p className="s13" style={{ minHeight: 40 }}>
        {sel == null || !bs[sel] ? <span className="muted">{t("Swipe right to go back in time. Tap a bar to see its values.")}</span>
          : <><strong>{label(bs[sel])}</strong><br /><span className="muted">{info(sel)}</span></>}
      </p>
      <div style={{ position: "relative" }}>
        <div className="viewer-axis" aria-hidden="true" style={{ height: H }}>
          {ax.ticks.map((t) => <span key={t} style={{ top: y(t) - 7 }}>{ax.fmt(t)}</span>)}
        </div>
        <div ref={scroller} className="viewer-scroll">
          <svg width={W} height={H} role="img" aria-label={`${TITLES[kind]}, ${bs.length} ${zoom === "year" ? "weeks" : "days"} up to today`}>
            {ax.ticks.map((t) => <line key={t} x1={0} x2={W} y1={y(t)} y2={y(t)} stroke="var(--divider)" />)}
            {kind === "mood" && <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="var(--border)" strokeWidth={1.5} />}
            {bands.length > 0 && <><MedRows bands={bands} left={bLeft} right={bRight} top={4} /><ChangeLines dates={changeDates} x={bLeft} top={0} bottom={H - padBottom} /></>}
            {bs.map((b, i) => {
              const x = i * slot + 6, bw = Math.max(4, slot - (zoom === "week" ? 14 : 5)), v = vals[i], on = sel === i;
              const day = new Date(b.start + "T00:00");
              const firstOfMonth = zoom === "year" ? day.getDate() <= 7 : day.getDate() === 1;
              const showDay = zoom === "week" || (zoom === "month" && (day.getDay() === 1 || i === bs.length - 1));
              const sel_ = on ? <rect x={x - 3} y={padTop - 4} width={bw + 6} height={plotH + 8} rx={6} fill="var(--tint)" /> : null;
              let mark: JSX.Element | null = null;
              if (v.v != null) {
                const isToday = b.end === end;
                const base = isToday ? "var(--accent)" : "var(--bar)";
                if (kind === "mood") {
                  const up = v.up ?? 0, down = v.down ?? 0;
                  mark = !up && !down ? <rect x={x} y={y(0) - 1.5} width={bw} height={3} rx={2} fill="var(--muted)" /> : (
                    <g>
                      {up > 0 && <rect x={x} y={y(up)} width={bw} height={y(0) - y(up)} rx={3} fill="var(--high)" />}
                      {down > 0 && <rect x={x} y={y(0)} width={bw} height={y(-down) - y(0)} rx={3} fill="var(--low)" />}
                    </g>
                  );
                } else if (kind === "window") {
                  mark = <rect x={x} y={y(Math.min(16, v.v))} width={bw} height={Math.max(3, y(Math.min(16, v.v2!)) - y(Math.min(16, v.v)))} rx={4} fill={base} />;
                } else if (kind === "pees") {
                  const night = v.v2 ?? 0;
                  mark = (<g><rect x={x} y={y(v.v)} width={bw} height={y(night) - y(v.v)} rx={3} fill="var(--bar-off)" /><rect x={x} y={y(night)} width={bw} height={y(0) - y(night)} fill="var(--muted)" /></g>);
                } else if (kind === "doses" && v.statuses) {
                  const dot = (st: string | undefined, cy: number) => st === "Taken" ? <circle cx={x + bw / 2} cy={cy} r={Math.min(7, bw / 2)} fill="var(--accent)" />
                    : st === "Late" ? <circle cx={x + bw / 2} cy={cy} r={Math.min(6, bw / 2 - 1)} fill="none" stroke="var(--warn)" strokeWidth={2} />
                    : st === "Missed" ? <text x={x + bw / 2} y={cy + 4} textAnchor="middle" style={{ fill: "var(--warn)", fontWeight: 700, fontSize: 13 }}>×</text> : null;
                  mark = <g>{dot(v.statuses.am, y(0.75))}{dot(v.statuses.pm, y(0.25))}</g>;
                } else {
                  let fill = base;
                  if (kind === "sleep" && zoom !== "year" && isShortNight(v.v, usualSleep(data.days, b.start))) fill = "var(--warn)";
                  mark = <rect x={x} y={y(Math.min(ax.max, v.v))} width={bw} height={Math.max(2, y(0) - y(Math.min(ax.max, v.v)))} rx={3} fill={fill} />;
                }
              }
              return (
                <g key={b.start} onClick={() => setSel(i)} style={{ cursor: "pointer" }}>
                  <rect x={x - slot / 2 + bw / 2} y={0} width={slot} height={H} fill="transparent" />
                  {sel_}{mark}
                  {firstOfMonth && <><line x1={x - 3} x2={x - 3} y1={padTop} y2={H - padBottom + 4} stroke="var(--border)" /><text x={x - 1} y={H - 4} style={{ fontWeight: 600, fill: "var(--ink)" }}>{fmtDate(b.start, { month: "short" })}{day.getMonth() === 0 || i < 3 ? ` ${b.start.slice(0, 4)}` : ""}</text></>}
                  {showDay && <text x={x + bw / 2} y={H - 20} textAnchor="middle">{day.getDate()}</text>}
                </g>
              );
            })}
            {kind === "doses" && zoom !== "year" && <><text x={2} y={y(0.75) - 10} style={{ fontSize: 10 }}>{t("Morning")}</text><text x={2} y={y(0.25) - 10} style={{ fontSize: 10 }}>{t("Evening")}</text></>}
          </svg>
        </div>
      </div>
      <p className="small muted">{t(zoom === "year" ? "Each bar is a week's average." : "Each bar is one day.")} {kind === "sleep" && zoom !== "year" ? t("Terracotta = 2 h+ under your usual.") : ""}{kind === "mood" ? ` ${t("Up above the line, down below: how much it got in the way, from mild (1) to severe (4).")}` : ""}</p>
    </div>
  );
}
