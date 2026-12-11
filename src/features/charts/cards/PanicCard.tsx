/**
 * Panic attacks over the period: a dot per attack at its day and time of day (filled = came out of the blue,
 * ring = something set it off, bigger = more symptoms), then counts and what was felt most often.
 */
import { FULL_ATTACK_MIN, PANIC_SYMPTOMS, panicStats } from "../../../domain/anxiety";
import { fmtDate, toMinutes } from "../../../domain/dates";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { barW, W, type Days } from "./layout";

const H = 120;

export function PanicCard({ dates, days }: { dates: string[]; days: Days }) {
  const s = panicStats(days, dates);
  const { gap, bw } = barW(dates.length);
  const fig = (label: string, value: string) => (
    <div className="col" style={{ gap: 2 }}><span className="num" style={{ fontSize: 22, fontWeight: 600 }}>{value}</span><span className="small muted">{label}</span></div>
  );
  const name = (id: string) => t(PANIC_SYMPTOMS.find(([k]) => k === id)?.[1] ?? id);
  const y = (tm: string) => 4 + (toMinutes(tm) / 1440) * (H - 8);
  const maxSym = Math.max(1, ...s.topSymptoms.map(([, n]) => n));
  return (
    <ChartCard title={t("Panic attacks")} stat={t("last {n} days", { n: dates.length })}
      legend={s.count ? [[t("Out of the blue"), sw("var(--warn)", true)], [t("Something set it off"), <i key="r" className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />], [t("Bigger = more symptoms"), <i key="b" />]] : undefined}>
      <div className="grid2" style={{ rowGap: 12 }}>
        {fig(t("attacks"), String(s.count))}
        {fig(t("average peak, of 10"), s.avgPeak == null ? "–" : s.avgPeak.toFixed(1))}
        {fig(t("out of the blue"), String(s.blue))}
        {fig(t("with {n}+ symptoms", { n: FULL_ATTACK_MIN }), String(s.full))}
        {fig(t("average length"), s.avgMin == null ? "–" : `${Math.round(s.avgMin)} min`)}
        {fig(t("days you avoided something"), String(s.avoidedDays))}
      </div>
      {s.count > 0 && (
        <div className="row" style={{ gap: 6, alignItems: "stretch" }}>
          <div className="col small muted" style={{ justifyContent: "space-between", width: 34, fontSize: 10 }}><span>00:00</span><span>12:00</span><span>24:00</span></div>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t("Each panic attack by day and time of day")} style={{ background: "var(--field)", borderRadius: 12 }}>
            {[6, 12, 18].map((h) => <line key={h} x1="0" x2={W} y1={4 + (h / 24) * (H - 8)} y2={4 + (h / 24) * (H - 8)} stroke="var(--divider)" strokeDasharray="2 4" />)}
            {dates.flatMap((d, i) => (days[d]?.panics ?? []).map((p) => {
              const r = 3 + Math.min(6, (p.symptoms?.length ?? 0) * 0.5);
              const cx = i * (bw + gap) + bw / 2;
              return <circle key={p.id} cx={cx} cy={y(p.t)} r={r} fill={p.blue === "yes" ? "var(--warn)" : "var(--card)"} stroke="var(--warn)" strokeWidth={2}>
                <title>{fmtDate(d, { day: "numeric", month: "short" })} {p.t} · {p.peak}/10 · {p.symptoms?.length ?? 0} {t("symptoms")}</title>
              </circle>;
            }))}
          </svg>
        </div>
      )}
      {s.count > 0 && <div className="between small muted" style={{ paddingLeft: 40 }}><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>}
      {s.topSymptoms.length > 0 && <>
        <span className="lab">{t("What was felt, share of attacks")}</span>
        {s.topSymptoms.slice(0, 6).map(([id, n]) => (
          <div key={id} className="row" style={{ gap: 10 }}>
            <span className="small" style={{ width: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name(id)}</span>
            <div style={{ flex: 1, height: 10, borderRadius: 5, background: "var(--field)" }}><div style={{ width: `${(n / maxSym) * 100}%`, height: "100%", borderRadius: 5, background: "var(--accent)" }} /></div>
            <span className="small muted num" style={{ width: 34, textAlign: "right" }}>{Math.round((n / s.count) * 100)}%</span>
          </div>
        ))}
      </>}
    </ChartCard>
  );
}
