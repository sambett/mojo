/**
 * Anxiety each day: the average as a line and a light band up to the worst moment (0–10), with panic attacks as dots.
 * Underneath, on the same days: coffee, sleep and as-needed doses, side by side so patterns can be seen.
 * Raw values only: no severity colours, cut-offs or claims of a link.
 */
import { ANX_MAX, dayAnxiety } from "../../../domain/anxiety";
import { bandPath, monotonePath, runs } from "../../../domain/curve";
import { fmtDate } from "../../../domain/dates";
import { sleepMinutes } from "../../../domain/rules";
import { mean } from "../../../domain/stats";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { W, type Days } from "./layout";

const TOP = 16, PH = 110, ROW = 16;

export function AnxietyChart({ dates, days, coffee, prn }: { dates: string[]; days: Days; coffee: boolean; prn: boolean }) {
  const LW = 52, col = (W - LW) / dates.length, bw = Math.max(2, col - 4);
  const cx = (i: number) => LW + i * col + col / 2;
  const xs = dates.map((_, i) => cx(i));
  const y = (v: number) => TOP + ((ANX_MAX - v) / ANX_MAX) * PH;
  const a = dates.map((d) => dayAnxiety(days[d]));
  const avg = a.map((x) => x.avg ?? x.peak), peak = a.map((x) => x.peak);
  const lineRuns = runs(xs, avg, y);
  const bandLo = runs(xs, a.map((x) => (x.peak != null && x.avg != null ? x.avg : null)), y);
  const panics = dates.map((d) => days[d]?.panics?.length ?? 0);
  const m = mean(avg.filter((v): v is number => v != null));
  const panicDays = panics.filter(Boolean).length;
  const rows: [string, (i: number) => string | null][] = [
    ...(coffee ? [[t("Coffee"), (i: number) => (days[dates[i]]?.coffee != null ? String(days[dates[i]]!.coffee) : null)] as [string, (i: number) => string | null]] : []),
    [t("Sleep h"), (i) => { const s = sleepMinutes(days[dates[i]]); return s == null ? null : String(Math.round(s / 60)); }],
    ...(prn ? [[t("As-needed"), (i: number) => (days[dates[i]]?.prn?.length ? String(days[dates[i]]!.prn!.length) : null)] as [string, (i: number) => string | null]] : []),
  ];
  const rowsTop = TOP + PH + 14;
  const H = rowsTop + rows.length * ROW;
  const small = dates.length > 14;
  return (
    <ChartCard title={t("Anxiety")} stat={(m == null ? t("not logged yet") : `${t("avg")} ${m.toFixed(1)} / 10`) + (panicDays ? ` · ${t(panicDays === 1 ? "{n} day with panic" : "{n} days with panic", { n: panicDays })}` : "")}
      legend={[[t("Average"), <i key="a" style={{ width: 14, borderTop: "3px solid var(--ink)" }} />], [t("Up to the worst"), sw("var(--accent)")], ...(panicDays ? [[t("Panic attack"), sw("var(--warn)", true)] as [string, JSX.Element]] : [])]}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t("Daily anxiety, average and worst, 0 to 10, with coffee and sleep underneath")}>
        {[0, 5, 10].map((v) => <g key={v}><line x1={LW} x2={W} y1={y(v)} y2={y(v)} stroke="var(--divider)" strokeDasharray={v ? "2 4" : undefined} /><text x={LW - 6} y={y(v) + 3} textAnchor="end" fontSize={9} fill="var(--muted)">{v}</text></g>)}
        {bandLo.map((r, k) => {
          const hi = r.map((p) => ({ x: p.x, y: y(peak[xs.indexOf(p.x)]!) }));
          return r.length > 1 ? <path key={k} d={bandPath(r, hi)} fill="var(--accent)" fillOpacity={0.28} /> : <line key={k} x1={r[0].x} x2={r[0].x} y1={r[0].y} y2={hi[0].y} stroke="var(--accent)" strokeOpacity={0.4} strokeWidth={Math.min(8, bw)} strokeLinecap="round" />;
        })}
        {lineRuns.map((r, k) => r.length > 1 ? <path key={k} d={monotonePath(r)} fill="none" stroke="var(--ink)" strokeWidth={2.4} strokeLinecap="round" /> : <circle key={k} cx={r[0].x} cy={r[0].y} r={3.5} fill="var(--ink)" />)}
        {avg.map((v, i) => v != null && <circle key={i} cx={xs[i]} cy={y(v)} r={small ? 1.8 : 2.6} fill="var(--ink)"><title>{fmtDate(dates[i], { day: "numeric", month: "short" })}: {a[i].avg != null ? `${a[i].avg} → ${a[i].peak}` : a[i].peak}</title></circle>)}
        {panics.map((n, i) => n > 0 && <g key={`p${i}`}><circle cx={xs[i]} cy={7} r={Math.min(5, bw / 2 + 1)} fill="var(--warn)" />{n > 1 && !small && <text x={xs[i]} y={10} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff">{n}</text>}</g>)}
        {rows.map(([label, f], k) => {
          const yy = rowsTop + k * ROW + 10;
          return <g key={label}>
            <line x1="0" x2={W} y1={yy - 11} y2={yy - 11} stroke="var(--divider)" />
            <text x={0} y={yy} fontSize={9} fill="var(--ink)">{label}</text>
            {dates.map((_, i) => { const v = f(i); return v == null ? null : <text key={i} x={xs[i]} y={yy} textAnchor="middle" fontSize={small ? 7 : 10} fill="var(--muted)">{v}</text>; })}
          </g>;
        })}
      </svg>
      <div className="between small muted" style={{ paddingLeft: `${(LW / W) * 100}%` }}><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
    </ChartCard>
  );
}
