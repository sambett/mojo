import { fmtDate } from "../../../domain/dates";
import { sleepMinutes } from "../../../domain/rules";
import { isShortNight, mean, usualSleep } from "../../../domain/stats";
import { barW, W, type Days } from "./layout";
import { OpenFull } from "./OpenFull";
import { t } from "../../../i18n";

export function SleepChart({ dates, days, end, onOpen }: { dates: string[]; days: Days; end: string; onOpen: () => void }) {
  const { gap, bw } = barW(dates.length);
  const usual = usualSleep(days, end);
  const hrs = dates.map((d) => sleepMinutes(days[d])).filter((m): m is number => m != null).map((m) => m / 60);
  const y = (h: number) => 140 - Math.min(140, (h / 10) * 140);
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>{t("Sleep per night")}</h2><span className="s13 muted">{hrs.length ? `${t("avg")} ${mean(hrs)!.toFixed(1)} h` : "–"}</span></div>
      <span className="small muted">{t("One bar per night. The dashed line is your usual; a warm bar is 2 h or more under it.")}</span>
      <svg viewBox={`0 0 ${W} 142`} width="100%" role="img" aria-label={t("Hours of sleep per night")}>
        <line x1="0" x2={W} y1="141" y2="141" stroke="var(--border)" />
        {[4, 8].map((h) => <g key={h}><line x1="0" x2={W} y1={y(h)} y2={y(h)} stroke="var(--divider)" strokeDasharray="2 4" /><text x={W - 2} y={y(h) - 3} textAnchor="end" fontSize={9} fill="var(--muted)">{h} h</text></g>)}
        {dates.map((d, i) => {
          const m = sleepMinutes(days[d]);
          if (m == null) return null;
          const h = m / 60;
          const fill = isShortNight(h, usual) ? "var(--warn)" : d === end ? "var(--accent)" : "var(--bar)";
          return <rect key={d} x={i * (bw + gap)} y={y(h)} width={bw} height={140 - y(h)} rx={3} fill={fill} />;
        })}
        {usual.hours != null && <line x1="0" x2={W} y1={y(usual.hours)} y2={y(usual.hours)} stroke="var(--muted)" strokeWidth={2} strokeDasharray="4 4" opacity={0.6} />}
      </svg>
      <div className="between small muted"><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--bar)" }} />{t("Night")}</span>
        <span><i className="sw" style={{ background: "var(--warn)" }} />{t("2 h+ under your usual")}</span>
        <span><i style={{ width: 14, borderTop: "2px dashed var(--muted)" }} />{usual.hours != null ? t("Your usual: {h} h (4-week average)", { h: usual.hours.toFixed(1) }) : t("Your usual (4-week average)")}</span>
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
