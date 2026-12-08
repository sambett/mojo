/**
 * Items × days, darker = stronger (0–3). Used for sped-up items, lithium body checks and anxiety body symptoms.
 * A light dot = logged as 0; empty = not logged. One hue, light to dark.
 */
import { fmtDate } from "../../../domain/dates";
import { t } from "../../../i18n";
import { ChartCard } from "../parts/ChartCard";
import { W, type Days } from "./layout";

export function Heatmap({ title, hint, dates, days, items, pick, color = "var(--accent)" }: {
  title: string; hint?: string; dates: string[]; days: Days; items: [string, string][];
  pick: (r: Days[string] | undefined) => Record<string, number> | undefined; color?: string;
}) {
  const LW = 116, ROW = 16;
  const cw = (W - LW) / dates.length;
  const H = items.length * ROW;
  const days3 = dates.filter((d) => pick(days[d])).length;
  return (
    <ChartCard title={title} stat={t("{n} days logged", { n: days3 })} hint={hint}
      legend={[[t("0"), <i key="0" className="sw" style={{ background: "var(--bar-off)", borderRadius: 999, width: 5, height: 5 }} />], ...[1, 2, 3].map((v) => [String(v), <i key={v} className="sw" style={{ background: color, opacity: 0.2 + v * 0.27 }} />] as [string, JSX.Element])]}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
        {items.map(([id, label], k) => (
          <g key={id} transform={`translate(0 ${k * ROW})`}>
            <text x={0} y={ROW / 2 + 3.5} fontSize={9.5} fill="var(--ink)">{t(label).length > 22 ? t(label).slice(0, 21) + "…" : t(label)}</text>
            {dates.map((d, i) => {
              const v = pick(days[d])?.[id];
              const x = LW + i * cw;
              if (v == null) return null;
              return v === 0
                ? <circle key={d} cx={x + cw / 2} cy={ROW / 2} r={1.6} fill="var(--bar-off)" />
                : <rect key={d} x={x + 0.75} y={1.5} width={Math.max(1, cw - 1.5)} height={ROW - 3} rx={2.5} fill={color} fillOpacity={0.2 + v * 0.27}><title>{fmtDate(d, { day: "numeric", month: "short" })}: {v}</title></rect>;
            })}
          </g>
        ))}
      </svg>
      <div className="between small muted" style={{ paddingLeft: `${(LW / W) * 100}%` }}><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
    </ChartCard>
  );
}
