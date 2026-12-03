/** Last 7 nights as small bars, with the average. */
import { addDays, weekdayLetter } from "../../domain/dates";
import { sleepMinutes } from "../../domain/rules";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export function WeekStrip() {
  const { data, date } = useMojo();
  let total = 0, count = 0;
  const bars = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6);
    const m = sleepMinutes(data.days[d]);
    const h = m == null ? 0 : m / 60;
    if (m != null) { total += h; count++; }
    const isDay = i === 6;
    return (
      <div key={d} className="col" style={{ alignItems: "center", gap: 4 }}>
        <div style={{ width: 10, height: Math.max(3, Math.round((h / 10) * 46)), borderRadius: 5, background: isDay ? "var(--accent)" : m == null ? "var(--divider)" : "var(--bar-off)" }} />
        <span style={{ fontSize: 11, color: isDay ? "var(--ink)" : "var(--muted)", fontWeight: isDay ? 700 : 400 }}>{weekdayLetter(d)}</span>
      </div>
    );
  });
  return (
    <section className="card pad between" aria-label={t("Sleep this week")}>
      <div className="col"><span style={{ fontWeight: 600, fontSize: 13 }}>{t("Sleep this week")}</span><span className="small muted">{count ? t("Average {n} h", { n: (total / count).toFixed(1) }) : t("No nights logged yet")}</span></div>
      <div className="row" style={{ alignItems: "flex-end", gap: 8 }}>{bars}</div>
    </section>
  );
}
