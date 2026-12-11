/**
 * The weight curve, full screen. The x axis is real time (weights come at irregular dates),
 * so zooming changes how many pixels one day gets. Pinch with two fingers or use the buttons.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { addDays, fmtDate, parseDate, today } from "../../domain/dates";
import type { WeightEntry } from "../../domain/types";
import { Icon } from "../../ui/Icons";
import { goLandscape } from "../charts/viewer/orientation";
import { useMojo } from "../../state/store";
import { buildHistory } from "../../domain/medications";
import { bandsIn, changesByDate } from "../../domain/timeline";
import { ChangeLines, MED_ROW, MedRows } from "../../ui/MedBand";
import { t } from "../../i18n";

type Zoom = "month" | "quarter" | "year" | "all";
/** How many days fit on the screen at each zoom. */
const WINDOW_DAYS: Record<Exclude<Zoom, "all">, number> = { month: 31, quarter: 92, year: 365 };
const ZOOM_LABEL: Record<Zoom, string> = { month: "Month", quarter: "3 months", year: "Year", all: "All" };
const DAY = 86_400_000;
const MIN_PPD = 0.15, MAX_PPD = 40;

/** Nice tick step for a kg range: 0.5, 1, 2 or 5 kg, about 5 lines. */
export function kgTicks(lo: number, hi: number): number[] {
  const step = [0.5, 1, 2, 5, 10].find((s) => (hi - lo) / s <= 6) ?? 10;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(1));
  return out;
}

export function WeightViewer({ list, kgFmt, onClose }: { list: WeightEntry[]; kgFmt: (v: number) => string; onClose: () => void }) {
  const [zoom, setZoom] = useState<Zoom | "pinch">(list.length > 40 ? "year" : "all");
  const [ppd, setPpd] = useState(1);
  const [sel, setSel] = useState<number | null>(list.length - 1);
  const [vw, setVw] = useState(window.innerWidth);
  const [vh, setVh] = useState(window.innerHeight);
  const [landscape, setLandscape] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const pinch = useRef<{ dist: number; ppd: number; dayAtCenter: number; centerX: number } | null>(null);

  useEffect(() => {
    history.pushState({ mojoChart: true }, "");
    const onPop = () => onClose();
    const onResize = () => { setVw(window.innerWidth); setVh(window.innerHeight); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("popstate", onPop); window.removeEventListener("resize", onResize); goLandscape(false); };
  }, [onClose]);

  // Time range: first weight to today, with a few days of air on both sides.
  const start = addDays(list[0].date, -4);
  const lastDay = list[list.length - 1].date > today() ? list[list.length - 1].date : today();
  const end = addDays(lastDay, 4);
  const spanDays = Math.max(1, Math.round((parseDate(end).getTime() - parseDate(start).getTime()) / DAY));
  const visibleW = Math.max(200, vw - 32 - 44 - 2);
  const fitPpd = visibleW / spanDays;
  const pxDay = zoom === "all" ? fitPpd : zoom === "pinch" ? ppd : Math.max(fitPpd, visibleW / WINDOW_DAYS[zoom]);
  const W = Math.max(visibleW, Math.round(spanDays * pxDay));
  // Medication bars on top, on the same time axis as the weights.
  const { data } = useMojo();
  const bands = useMemo(() => bandsIn(buildHistory(data.prescriptions, data.helped), start, end), [data.prescriptions, data.helped, start, end]);
  const changes = changesByDate(data.prescriptions).map((c) => c.date).filter((d) => d > start && d <= end);
  const medH = bands.length ? bands.length * MED_ROW + 8 : 0;
  const H = Math.max(170, vh - 260) + medH, padT = 16 + medH, padB = 34, plotH = H - padT - padB;

  const kgs = list.map((w) => w.kg);
  const lo = Math.floor(Math.min(...kgs) - 1), hi = Math.ceil(Math.max(...kgs) + 1);
  const ticks = useMemo(() => kgTicks(lo, hi), [lo, hi]);
  const t0 = parseDate(start).getTime();
  const x = (d: string) => ((parseDate(d).getTime() - t0) / DAY) * ((W - 14) / spanDays); // 14 px of air on the right
  const y = (kg: number) => padT + (1 - (kg - lo) / (hi - lo)) * plotH;

  // Open at the latest weight; keep the right end in view when the zoom buttons change.
  useLayoutEffect(() => { const el = scroller.current; if (el && zoom !== "pinch") el.scrollLeft = el.scrollWidth; }, [zoom, vw]);

  // Month and year marks along the bottom.
  const marks = useMemo(() => {
    const out: { d: string; label: string; strong: boolean }[] = [];
    const s = parseDate(start);
    const cur = new Date(s.getFullYear(), s.getMonth() + 1, 1);
    const e = parseDate(end);
    const step = pxDay * 30 < 34 ? (pxDay * 30 * 3 < 34 ? 12 : 3) : 1; // skip months when they get too tight
    while (cur <= e) {
      if (cur.getMonth() % step === 0 || cur.getMonth() === 0) {
        const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-01`;
        out.push({ d: iso, label: cur.getMonth() === 0 || step === 12 ? String(cur.getFullYear()) : fmtDate(iso, { month: "short" }), strong: cur.getMonth() === 0 });
      }
      cur.setMonth(cur.getMonth() + 1);
    }
    return out;
  }, [start, end, pxDay]);

  // Two-finger pinch: zoom around the point between the fingers.
  const dist = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const onTouchStart = (e: React.TouchEvent) => {
    const el = scroller.current;
    if (e.touches.length !== 2 || !el) return;
    const rect = el.getBoundingClientRect();
    const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
    pinch.current = { dist: dist(e.touches), ppd: W / spanDays, dayAtCenter: (el.scrollLeft + centerX) / (W / spanDays), centerX };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const p = pinch.current, el = scroller.current;
    if (!p || e.touches.length !== 2 || !el) return;
    const next = Math.min(MAX_PPD, Math.max(Math.min(MIN_PPD, fitPpd), p.ppd * (dist(e.touches) / p.dist)));
    setPpd(next); setZoom("pinch");
    requestAnimationFrame(() => { el.scrollLeft = p.dayAtCenter * Math.max(next, fitPpd) - p.centerX; });
  };
  const onTouchEnd = () => { pinch.current = null; };

  const toggleLandscape = async () => setLandscape(await goLandscape(!landscape));
  const s = sel != null ? list[sel] : null;
  const prev = sel != null && sel > 0 ? list[sel - 1] : null;
  const pts = list.map((w) => `${x(w.date).toFixed(1)},${y(w.kg).toFixed(1)}`).join(" ");
  const r = list.length > 120 && pxDay < 1 ? 2.5 : 4.5;

  return (
    <div className="viewer" role="dialog" aria-label={t("Weight, full screen")}>
      <header className="between" style={{ gap: 8 }}>
        <button className="iconbtn" onClick={() => history.back()} aria-label={t("Close full screen chart")}><Icon.x /></button>
        <h2 style={{ flex: 1, minWidth: 0 }}>{t("Weight")}</h2>
        <button className="iconbtn" onClick={toggleLandscape} aria-pressed={landscape} aria-label={t("Turn the chart sideways")}><Icon.rotate /></button>
      </header>
      <div className="seg" role="group" aria-label={t("Zoom")} style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
        {(["month", "quarter", "year", "all"] as Zoom[]).map((z) => (
          <button key={z} aria-pressed={z === zoom} onClick={() => setZoom(z)}>{t(ZOOM_LABEL[z])}</button>
        ))}
      </div>
      <p className="s13" style={{ minHeight: 40, margin: 0 }}>
        {s ? (<><strong>{kgFmt(s.kg)} kg</strong> · {fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}<br />
          <span className="muted">{prev ? `${s.kg - prev.kg >= 0 ? "+" : "−"}${kgFmt(Math.abs(+(s.kg - prev.kg).toFixed(1)))} kg since ${fmtDate(prev.date, { day: "numeric", month: "short" })}` : t("First weight")}{s.note ? ` · ${s.note}` : ""}</span></>)
          : <span className="muted">{t("Pinch to zoom, swipe to move. Tap a point for its details.")}</span>}
      </p>
      <div style={{ position: "relative" }}>
        <div className="viewer-axis" aria-hidden="true" style={{ height: H }}>
          {ticks.map((t) => <span key={t} style={{ top: y(t) - 7 }}>{kgFmt(t)}</span>)}
        </div>
        <div ref={scroller} className="viewer-scroll pinchable" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
          <svg width={W} height={H} role="img" aria-label={`Weight from ${kgFmt(list[0].kg)} kg to ${kgFmt(list[list.length - 1].kg)} kg, ${list.length} readings`}>
            {bands.length > 0 && <><MedRows bands={bands} left={x} right={(d) => x(addDays(d, 1))} top={4} /><ChangeLines dates={changes} x={x} top={0} bottom={H - padB} /></>}
            {ticks.map((t) => <line key={t} x1={0} x2={W} y1={y(t)} y2={y(t)} stroke="var(--divider)" />)}
            {marks.map((m) => (
              <g key={m.d}>
                <line x1={x(m.d)} x2={x(m.d)} y1={padT} y2={H - padB + 4} stroke="var(--border)" strokeWidth={m.strong ? 1.5 : 1} />
                <text x={x(m.d) + 3} y={H - 6} style={{ fontWeight: m.strong ? 700 : 500, fill: m.strong ? "var(--ink)" : undefined }}>{m.label}</text>
              </g>
            ))}
            <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
            {list.map((w, i) => (
              <g key={w.id} onClick={() => setSel(i)} style={{ cursor: "pointer" }}>
                <circle cx={x(w.date)} cy={y(w.kg)} r={14} fill="transparent" />
                <circle cx={x(w.date)} cy={y(w.kg)} r={sel === i ? r + 2.5 : r} fill={sel === i ? "var(--accent)" : "var(--card)"} stroke="var(--accent)" strokeWidth={2} />
                {pxDay >= 6 && <text x={x(w.date)} y={y(w.kg) - 10} textAnchor="middle">{kgFmt(w.kg)}</text>}
              </g>
            ))}
          </svg>
        </div>
      </div>
      <p className="small muted" style={{ margin: 0 }}>{t("{n} weights.", { n: list.length })}{vw < vh ? " " + t("Turn your phone sideways for a wider view.") : ""}</p>
    </div>
  );
}
