/** Facing vs avoiding: exposures practised (up) and days something was avoided (down), mirrored around one line. */
import { fmtDate } from "../../../domain/dates";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { barW, W, type Days } from "./layout";

export function ExposureChart({ dates, days }: { dates: string[]; days: Days }) {
  const { gap, bw } = barW(dates.length);
  const up = dates.map((d) => days[d]?.exposures?.length ?? 0);
  const down = dates.map((d) => (days[d]?.avoided || days[d]?.avoidTags?.length ? Math.max(1, days[d]?.avoidTags?.length ?? 1) : 0));
  const max = Math.max(2, ...up, ...down), U = 34 / max, mid = 40;
  const list = dates.flatMap((d) => (days[d]?.exposures ?? []).map((e) => ({ d, ...e })));
  const safety = new Map<string, number>();
  dates.forEach((d) => days[d]?.safety?.forEach((s) => safety.set(s, (safety.get(s) ?? 0) + 1)));
  return (
    <ChartCard title={t("Facing and avoiding")} stat={t("{a} exposures · {b} days avoided", { a: list.length, b: down.filter(Boolean).length })}
      legend={[[t("Exposure practice"), sw("var(--accent)")], [t("Avoided (number of things)"), sw("var(--warn)")]]}>
      <svg viewBox={`0 0 ${W} ${mid * 2}`} width="100%" role="img" aria-label={t("Exposures above the line, avoidance below")}>
        <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--border)" />
        {dates.map((d, i) => <g key={d}>
          {up[i] > 0 && <rect x={i * (bw + gap)} y={mid - up[i] * U} width={bw} height={up[i] * U - 1} rx={2} fill="var(--accent)" />}
          {down[i] > 0 && <rect x={i * (bw + gap)} y={mid + 1} width={bw} height={down[i] * U - 1} rx={2} fill="var(--warn)" />}
        </g>)}
      </svg>
      <div className="between small muted"><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
      {list.length > 0 && <dl className="dl">{list.slice(-5).reverse().map((e) => (
        <div key={e.id}><dt>{fmtDate(e.d, { day: "numeric", month: "short" })} · {e.task}</dt><dd>{e.start ?? "–"} → {e.peak ?? "–"} → {e.end ?? "–"}</dd></div>
      ))}</dl>}
      {list.length > 0 && <span className="small muted">{t("Distress at start → peak → end, 0 to 100.")}</span>}
    </ChartCard>
  );
}
