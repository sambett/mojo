import { doseLog, isDue, scheduleOf } from "../../../domain/schedule";
import type { DoseStatus } from "../../../domain/types";
import { lastDates } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { Dot, DotGrid, Empty } from "../parts/DotGrid";
import type { Days } from "./layout";

function Mark({ st, due }: { st?: DoseStatus; due: boolean }) {
  if (!due) return <span title={t("None due")} style={{ width: 8, height: 2, background: "var(--border)" }} />;
  if (st === "Taken") return <Dot color="var(--accent)" size={16} title={t("On time")} />;
  if (st === "Late") return <Dot color="var(--warn)" ring title={t("Late")} />;
  if (st === "Missed") return <span title={t("Missed")} style={{ fontWeight: 700, color: "var(--warn)" }}>×</span>;
  return <Empty title={t("No entry")} />;
}

/** Last 7 days of every dose in your schedule. */
export function DosesChart({ days, end, onOpen }: { days: Days; end: string; onOpen: () => void }) {
  const { data } = useMojo();
  const d7 = lastDates(end, 7);
  const doses = scheduleOf(data.settings).doses;
  const n = { Taken: 0, Late: 0, Missed: 0 } as Record<DoseStatus, number>;
  for (const d of d7) for (const slot of doses) { const st = doseLog(days[d], slot.id).st; if (st && st !== "None due" && isDue(days[d], slot)) n[st]++; }
  const tot = n.Taken + n.Late + n.Missed;
  const stat = tot ? [t("{n} of {m} on time", { n: n.Taken, m: tot }), n.Late && t("{n} late", { n: n.Late }), n.Missed && t("{n} missed", { n: n.Missed })].filter(Boolean).join(" · ") : t("last 7 days");
  return (
    <ChartCard title={t("Doses")} stat={stat} hint={t("Last 7 days. A dash means no dose was due.")} onOpen={onOpen} legend={[
      [t("On time"), sw("var(--accent)", true)], [t("Late"), <i key="l" className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />], [t("Missed"), <b key="m" style={{ color: "var(--warn)" }}>×</b>],
    ]}>
      <DotGrid dates={d7} rows={doses.map((slot) => ({
        key: slot.id, label: t(slot.name),
        cells: d7.map((d) => <Mark st={doseLog(days[d], slot.id).st} due={!days[d] || isDue(days[d], slot)} />),
      }))} />
    </ChartCard>
  );
}
