import { STRESS_LEVELS } from "../../../domain/signals";
import { lastDates } from "../../../domain/stats";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { Dot, DotGrid, Empty } from "../parts/DotGrid";
import type { DotRow } from "../parts/DotGrid";
import type { Days } from "./layout";

/** Stress or conflict, and (with mood) exciting wins: both can tip mood, last 7 days. */
export function StressChart({ days, end, wins }: { days: Days; end: string; wins: boolean }) {
  const d7 = lastDates(end, 7);
  const stressed = d7.filter((d) => (days[d]?.stress ?? 0) > 0).length;
  const rows: DotRow[] = [{
    key: "stress", label: t("Stress or conflict"),
    cells: d7.map((d) => {
      const v = days[d]?.stress;
      if (v == null) return <Empty />;
      return v === 0 ? <Dot color="var(--bar-off)" size={8} title={t(STRESS_LEVELS[0])} /> : <Dot color="var(--warn)" ring={v === 1} title={t(STRESS_LEVELS[v])} />;
    }),
  }];
  if (wins) rows.push({ key: "win", label: t("Exciting win"), cells: d7.map((d) => (days[d]?.win ? <Dot color="var(--high)" title={t("Yes")} /> : days[d]?.win === false ? <Dot color="var(--bar-off)" size={8} /> : <Empty />)) });
  return (
    <ChartCard title={wins ? t("Stress and wins") : t("Stress or conflict")} stat={t("{n} of 7 days with stress", { n: stressed })}
      hint={wins ? t("Last 7 days. Stress and exciting wins can both tip the mood, in opposite directions.") : t("Last 7 days.")}
      legend={[[t("Some"), <i key="s" className="sw" style={{ borderRadius: 999, border: "2px solid var(--warn)" }} />], [t("A lot"), sw("var(--warn)", true)], ...(wins ? [[t("Win"), sw("var(--high)", true)] as [string, JSX.Element]] : [])]}>
      <DotGrid dates={d7} rows={rows} />
    </ChartCard>
  );
}
