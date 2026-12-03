import { fmtDate } from "../../../domain/dates";
import { ANX_MAX, severityWord, worstPanic } from "../../../domain/anxiety";
import { mean } from "../../../domain/stats";
import { t } from "../../../i18n";
import { barW, W, type Days } from "./layout";

const H = 120, TOP = 14;
const fill = (v: number) => (v >= 7 ? "var(--warn)" : v >= 4 ? "var(--accent)" : "var(--bar)");

/** Highest anxiety each day (0–10), with a dot above days that had a panic attack. */
export function AnxietyChart({ dates, days }: { dates: string[]; days: Days }) {
  const { gap, bw } = barW(dates.length);
  const vals = dates.map((d) => days[d]?.anx ?? null);
  const got = vals.filter((v): v is number => v != null);
  const panicDays = dates.filter((d) => days[d]?.panics?.length).length;
  const avg = mean(got);
  const y = (v: number) => TOP + H - (v / ANX_MAX) * H;
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>{t("Anxiety")}</h2>
        <span className="s13 muted">{avg == null ? t("not logged yet") : `${t("avg")} ${avg.toFixed(1)} · ${t(severityWord(Math.round(avg)))}`}{panicDays ? ` · ${t(panicDays === 1 ? "{n} day with panic" : "{n} days with panic", { n: panicDays })}` : ""}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${TOP + H + 2}`} width="100%" role="img" aria-label={t("Highest anxiety each day, 0 to 10, dots mark panic attacks")}>
        {[4, 7].map((v) => <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="var(--divider)" strokeDasharray="3 4" />)}
        <line x1="0" x2={W} y1={TOP + H + 1} y2={TOP + H + 1} stroke="var(--border)" />
        {dates.map((d, i) => {
          const v = vals[i], x = i * (bw + gap), p = worstPanic(days[d] ?? {});
          return (
            <g key={d}>
              {v != null && <rect x={x} y={y(Math.max(v, 0.2))} width={bw} height={TOP + H - y(Math.max(v, 0.2))} rx={3} fill={fill(v)} />}
              {p != null && <circle cx={x + bw / 2} cy={6} r={Math.min(5, bw / 2)} fill="var(--warn)"><title>{t("Panic attack, peak {v}/10", { v: p })}</title></circle>}
            </g>
          );
        })}
      </svg>
      <div className="between small muted"><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--bar)" }} />{t("0–3 mild")}</span>
        <span><i className="sw" style={{ background: "var(--accent)" }} />{t("4–6 moderate")}</span>
        <span><i className="sw" style={{ background: "var(--warn)" }} />{t("7+ severe")}</span>
        <span><i className="sw" style={{ borderRadius: 999, background: "var(--warn)" }} />{t("Panic attack")}</span>
      </div>
    </section>
  );
}
