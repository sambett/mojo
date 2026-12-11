/** As-needed doses: how many each day (bars), then each dose with anxiety before → after. Supports the "medication use and effect" talk. */
import { PRN_REASONS } from "../../../domain/anxiety";
import { fmtDate } from "../../../domain/dates";
import { t } from "../../../i18n";
import { BarSeries } from "../parts/BarSeries";
import { ChartCard } from "../parts/ChartCard";
import type { Days } from "./layout";

export function PrnChart({ dates, days }: { dates: string[]; days: Days }) {
  const counts = dates.map((d) => (days[d] ? days[d].prn?.length ?? 0 : null));
  const all = dates.flatMap((d) => (days[d]?.prn ?? []).map((p) => ({ d, ...p })));
  const byMed = new Map<string, number>();
  all.forEach((p) => byMed.set(`${p.med}${p.dose ? " " + p.dose : ""}`, (byMed.get(`${p.med}${p.dose ? " " + p.dose : ""}`) ?? 0) + 1));
  return (
    <ChartCard title={t("As-needed medication")} stat={t("{n} doses", { n: all.length })}>
      <BarSeries dates={dates} values={counts} max={Math.max(2, ...counts.map((v) => v ?? 0))} height={60} ticks={[[Math.max(2, ...counts.map((v) => v ?? 0)), String(Math.max(2, ...counts.map((v) => v ?? 0)))], [0, "0"]]} color={() => "var(--accent)"} label={t("As-needed doses per day")} />
      {byMed.size > 0 && <span className="s13">{[...byMed.entries()].map(([m, n]) => `${m}: ${n}×`).join(" · ")}</span>}
      {all.length > 0 && (
        <dl className="dl">
          {all.slice(-8).reverse().map((p) => (
            <div key={p.id}><dt>{fmtDate(p.d, { day: "numeric", month: "short" })} {p.t} · {p.med}{p.reason ? ` · ${t(PRN_REASONS.find(([k]) => k === p.reason)?.[1] ?? "")}` : ""}</dt>
              <dd>{p.before ?? "–"} → {p.after ?? "–"}</dd></div>
          ))}
        </dl>
      )}
      {all.length > 0 && <span className="small muted">{t("Anxiety before → 30–60 min after, 0 to 10. Last 8 shown.")}</span>}
    </ChartCard>
  );
}
