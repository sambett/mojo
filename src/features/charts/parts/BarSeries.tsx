/**
 * One bar per day. With a negative minimum the bars grow up and down from a zero line (e.g. energy −3..+3).
 * Days with no value leave a gap. Optional dashed reference lines and a marker dot above a day.
 */
import { fmtDate } from "../../../domain/dates";
import { t } from "../../../i18n";
import { barW, W } from "../cards/layout";

export function BarSeries({ dates, values, min = 0, max, color, height = 110, refs = [], marks, label }: {
  dates: string[]; values: (number | null)[]; min?: number; max: number; color: (v: number) => string;
  height?: number; refs?: number[]; marks?: boolean[]; label: string;
}) {
  const { gap, bw } = barW(dates.length);
  const top = marks ? 14 : 2;
  const y = (v: number) => top + ((max - Math.max(min, Math.min(max, v))) / (max - min)) * height;
  const zero = y(Math.max(min, 0));
  return (
    <>
      <svg viewBox={`0 0 ${W} ${top + height + 2}`} width="100%" role="img" aria-label={label}>
        {refs.map((v) => <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="var(--divider)" strokeDasharray="3 4" />)}
        <line x1="0" x2={W} y1={zero} y2={zero} stroke="var(--border)" />
        {dates.map((d, i) => {
          const v = values[i], x = i * (bw + gap);
          return (
            <g key={d}>
              {v != null && (v === 0
                ? <rect x={x} y={zero - 1.5} width={bw} height={3} rx={1.5} fill="var(--muted)" />
                : <rect x={x} y={Math.min(y(v), zero)} width={bw} height={Math.max(2, Math.abs(zero - y(v)))} rx={3} fill={color(v)} />)}
              {marks?.[i] && <circle cx={x + bw / 2} cy={6} r={Math.min(5, bw / 2)} fill="var(--warn)" />}
            </g>
          );
        })}
      </svg>
      <div className="between small muted"><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
    </>
  );
}
