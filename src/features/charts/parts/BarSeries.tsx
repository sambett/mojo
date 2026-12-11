/**
 * One bar per day. With a negative minimum the bars grow up and down from a zero line (e.g. energy −3..+3).
 * Days with no value leave a gap. Optional dashed reference lines, a marker dot above a day, and `ticks`:
 * labels for the vertical axis, drawn in a left margin so every bar can be read against them.
 */
import { fmtDate } from "../../../domain/dates";
import { t } from "../../../i18n";
import { barW, W } from "../cards/layout";

const MARGIN = 50;

export function BarSeries({ dates, values, min = 0, max, color, height = 110, refs = [], marks, ticks, label }: {
  dates: string[]; values: (number | null)[]; min?: number; max: number; color: (v: number) => string;
  height?: number; refs?: number[]; marks?: boolean[]; ticks?: [value: number, label: string][]; label: string;
}) {
  const left = ticks?.length ? MARGIN : 0;
  const { gap, bw } = barW(dates.length, W - left);
  const top = marks ? 14 : 8;
  const y = (v: number) => top + ((max - Math.max(min, Math.min(max, v))) / (max - min)) * height;
  const zero = y(Math.max(min, 0));
  return (
    <>
      <svg viewBox={`0 0 ${W} ${top + height + 2}`} width="100%" role="img" aria-label={label}>
        {ticks?.map(([v, l]) => <g key={v}><line x1={left} x2={W} y1={y(v)} y2={y(v)} stroke="var(--divider)" strokeDasharray="2 4" /><text x={left - 5} y={y(v) + 3} textAnchor="end" fontSize={9} fill="var(--muted)">{l}</text></g>)}
        {refs.map((v) => <line key={v} x1={left} x2={W} y1={y(v)} y2={y(v)} stroke="var(--divider)" strokeDasharray="3 4" />)}
        <line x1={left} x2={W} y1={zero} y2={zero} stroke="var(--border)" />
        {dates.map((d, i) => {
          const v = values[i], x = left + i * (bw + gap);
          return (
            <g key={d}>
              {v != null && (v === 0
                ? <rect x={x} y={zero - 1.5} width={bw} height={3} rx={1.5} fill="var(--muted)" />
                : <rect x={x} y={Math.min(y(v), zero)} width={bw} height={Math.max(2, Math.abs(zero - y(v)))} rx={3} fill={color(v)}><title>{fmtDate(d, { day: "numeric", month: "short" })}: {Math.round(v * 10) / 10}</title></rect>)}
              {marks?.[i] && <circle cx={x + bw / 2} cy={6} r={Math.min(5, bw / 2)} fill="var(--warn)" />}
            </g>
          );
        })}
      </svg>
      <div className="between small muted" style={{ paddingLeft: `${(left / W) * 100}%` }}><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
    </>
  );
}
