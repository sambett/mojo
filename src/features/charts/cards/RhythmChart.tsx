/** Daily rhythm: five anchor times per day on one clock axis (wake, first contact, start, dinner, bed). Dots lining up = a steady rhythm. */
import { ANCHORS } from "../../../domain/bipolar";
import { fmtDate, toMinutes } from "../../../domain/dates";
import { t } from "../../../i18n";
import { ChartCard } from "../parts/ChartCard";
import { W, type Days } from "./layout";

const ROWS: [string, string][] = [["wake", "Woke up"], ...ANCHORS.map(([k, l]) => [k, l] as [string, string]), ["bed", "To bed"]];
const START = 4 * 60; // 04:00 → 04:00 next day

export function RhythmChart({ dates, days }: { dates: string[]; days: Days }) {
  const LW = 92, ROW = 18, H = ROWS.length * ROW;
  const x = (tm: string) => { let m = toMinutes(tm) - START; if (m < 0) m += 1440; return LW + (m / 1440) * (W - LW); };
  const get = (d: string, k: string) => { const r = days[d]; return k === "wake" ? r?.wake : k === "bed" ? days[dates[dates.indexOf(d) + 1]]?.bed : r?.anchors?.[k as "contact"]; };
  const n = dates.filter((d) => days[d]?.anchors).length;
  return (
    <ChartCard title={t("Daily rhythm")} stat={t("{n} days with anchors", { n })} hint={t("Each dot is one day. Dots close together mean a steady rhythm.")}>
      <svg viewBox={`0 0 ${W} ${H + 12}`} width="100%" role="img" aria-label={t("Anchor times of each day on a clock")}>
        {[8, 12, 16, 20, 24].map((h) => { const xx = x(`${String(h % 24).padStart(2, "0")}:00`); return <g key={h}><line x1={xx} x2={xx} y1={0} y2={H} stroke="var(--divider)" strokeDasharray="2 4" /><text x={xx} y={H + 10} fontSize={9} textAnchor="middle" fill="var(--muted)">{`${h % 24}:00`}</text></g>; })}
        {ROWS.map(([k, l], j) => (
          <g key={k} transform={`translate(0 ${j * ROW})`}>
            <text x={0} y={ROW / 2 + 3.5} fontSize={10} fill="var(--ink)">{t(l).length > 18 ? t(l).slice(0, 17) + "…" : t(l)}</text>
            {dates.map((d) => { const v = get(d, k); return v ? <circle key={d} cx={x(v)} cy={ROW / 2} r={3.2} fill="var(--accent)" fillOpacity={0.55}><title>{fmtDate(d, { day: "numeric", month: "short" })} {v}</title></circle> : null; })}
          </g>
        ))}
      </svg>
    </ChartCard>
  );
}
