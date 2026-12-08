/** Blood tests as a plain table, newest first, values exactly as typed. No ranges, no colours. */
import { fmtDate } from "../../../domain/dates";
import type { LabEntry } from "../../../domain/types";
import { t } from "../../../i18n";
import { ChartCard } from "../parts/ChartCard";

export function LabsCard({ labs }: { labs: LabEntry[] }) {
  const list = [...labs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
  return (
    <ChartCard title={t("Blood tests")} stat={t("{n} in total", { n: labs.length })}>
      <dl className="dl">{list.map((l) => (
        <div key={l.id}><dt>{fmtDate(l.date, { day: "numeric", month: "short", year: "2-digit" })} · {t(l.test)}{l.hoursPostDose != null ? ` · ${l.hoursPostDose} h` : ""}</dt><dd>{l.value}</dd></div>
      ))}</dl>
      <a className="link" href="#labs" style={{ alignSelf: "flex-end" }}>{t("All blood tests")} →</a>
    </ChartCard>
  );
}
