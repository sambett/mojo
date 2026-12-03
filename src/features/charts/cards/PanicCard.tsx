import { PANIC_SYMPTOMS, panicStats } from "../../../domain/anxiety";
import { t } from "../../../i18n";
import { ChartCard } from "../parts/ChartCard";
import type { Days } from "./layout";

const PARTS: [keyof ReturnType<typeof panicStats>["byPart"], string][] = [["morning", "Morning"], ["day", "Afternoon"], ["evening", "Evening"], ["night", "Night"]];

/** Panic attacks over the period: how many, how bad, how long, what you felt, when, and avoidance and worry. */
export function PanicCard({ dates, days }: { dates: string[]; days: Days }) {
  const s = panicStats(days, dates);
  const fig = (label: string, value: string) => (
    <div className="col" style={{ gap: 2 }}><span className="num" style={{ fontSize: 22, fontWeight: 600 }}>{value}</span><span className="small muted">{label}</span></div>
  );
  const maxPart = Math.max(1, ...Object.values(s.byPart));
  const name = (id: string) => t(PANIC_SYMPTOMS.find(([k]) => k === id)?.[1] ?? id);
  return (
    <ChartCard title={t("Panic attacks")} stat={t("last {n} days", { n: dates.length })}>
      <div className="grid2" style={{ rowGap: 12 }}>
        {fig(t("attacks"), String(s.count))}
        {fig(t("average peak, of 10"), s.avgPeak == null ? "–" : s.avgPeak.toFixed(1))}
        {fig(t("average length"), s.avgMin == null ? "–" : `${Math.round(s.avgMin)} min`)}
        {fig(t("left the situation"), s.leftShare == null ? "–" : `${Math.round(s.leftShare * 100)}%`)}
        {fig(t("days you avoided something"), String(s.avoidedDays))}
        {fig(t("worry time a day"), s.worryAvgMin == null ? "–" : `${Math.round(s.worryAvgMin)} min`)}
      </div>
      {s.count > 0 && (
        <>
          <span className="lab">{t("When they happened")}</span>
          {PARTS.map(([k, l]) => (
            <div key={k} className="row" style={{ gap: 10 }}>
              <span className="small" style={{ width: 80 }}>{t(l)}</span>
              <div style={{ flex: 1, height: 12, borderRadius: 6, background: "var(--field)" }}>
                <div style={{ width: `${(s.byPart[k] / maxPart) * 100}%`, height: "100%", borderRadius: 6, background: "var(--warn)" }} />
              </div>
              <span className="small muted num" style={{ width: 18, textAlign: "right" }}>{s.byPart[k]}</span>
            </div>
          ))}
        </>
      )}
      {s.topSymptoms.length > 0 && <span className="s13"><strong>{t("Most common")}:</strong> {s.topSymptoms.slice(0, 3).map(([id, n]) => `${name(id)} (${n})`).join(", ")}</span>}
    </ChartCard>
  );
}
