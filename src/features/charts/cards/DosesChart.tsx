import { weekdayLetter } from "../../../domain/dates";
import { doseLog, isDue, scheduleOf } from "../../../domain/schedule";
import type { DoseStatus } from "../../../domain/types";
import { lastDates } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import { t } from "../../../i18n";
import type { Days } from "./layout";
import { OpenFull } from "./OpenFull";

/** One small mark per day and dose. */
function Mark({ st, due }: { st?: DoseStatus; due: boolean }) {
  if (!due) return <span title={t("None due")} style={{ width: 6, height: 2, background: "var(--border)" }} />;
  if (st === "Taken") return <span title={t("On time")} style={{ width: 16, height: 16, borderRadius: 999, background: "var(--accent)" }} />;
  if (st === "Late") return <span title={t("Late")} style={{ width: 14, height: 14, borderRadius: 999, border: "2px solid var(--warn)" }} />;
  if (st === "Missed") return <span title={t("Missed")} style={{ fontWeight: 700, color: "var(--warn)" }}>×</span>;
  return <span title={t("No entry")} style={{ width: 6, height: 6, borderRadius: 999, background: "var(--border)" }} />;
}

/** Last 7 days of every dose in your schedule. */
export function DosesChart({ days, end, onOpen }: { days: Days; end: string; onOpen: () => void }) {
  const { data } = useMojo();
  const d7 = lastDates(end, 7);
  const doses = scheduleOf(data.settings).doses;
  const count = { Taken: 0, Late: 0, Missed: 0 } as Record<DoseStatus, number>;
  for (const d of d7) for (const slot of doses) { const st = doseLog(days[d], slot.id).st; if (st && isDue(days[d], slot)) count[st]++; }
  const tot = count.Taken + count.Late + count.Missed;
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>{t("Doses")}</h2><span className="s13 muted">{tot ? t("{n} of {m} on time", { n: count.Taken, m: tot }) + (count.Late ? ` · ${t("{n} late", { n: count.Late })}` : "") + (count.Missed ? ` · ${t("{n} missed", { n: count.Missed })}` : "") : t("last 7 days")}</span></div>
      {doses.map((slot) => (
        <div key={slot.id} className="row" style={{ gap: 10 }}>
          <span title={t(slot.name)} style={{ width: 96, fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t(slot.name)}</span>
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, justifyItems: "center", alignItems: "center" }}>
            {d7.map((d) => <Mark key={d} st={doseLog(days[d], slot.id).st} due={!days[d] || isDue(days[d], slot)} />)}
          </div>
        </div>
      ))}
      <div className="row small muted" style={{ paddingLeft: 106, justifyContent: "space-between" }}>{d7.map((d) => <span key={d}>{weekdayLetter(d)}</span>)}</div>
      <div className="legend">
        <span><i className="sw" style={{ borderRadius: 999, background: "var(--accent)" }} />{t("On time")}</span>
        <span><i className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />{t("Late")}</span>
        <span><b style={{ color: "var(--warn)" }}>×</b>{t("Missed")}</span>
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
