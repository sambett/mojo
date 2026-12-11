import { ENERGY_MAX, ENERGY_MIN, ENERGY_WORDS } from "../../../domain/signals";
import { mean } from "../../../domain/stats";
import { t } from "../../../i18n";
import { BarSeries } from "../parts/BarSeries";
import { ChartCard, sw } from "../parts/ChartCard";
import type { Days } from "./layout";

/** Energy each day, −3 (very low) to +3 (very high), from the zero line of your usual. */
export function EnergyChart({ dates, days }: { dates: string[]; days: Days }) {
  const vals = dates.map((d) => days[d]?.energy ?? null);
  const avg = mean(vals.filter((v): v is number => v != null));
  return (
    <ChartCard title={t("Energy")} stat={avg == null ? t("not logged yet") : `${t("avg")} ${avg > 0 ? "+" : ""}${avg.toFixed(1)} · ${t(ENERGY_WORDS[Math.round(avg)])}`}
      hint={t("How much energy you had compared with your usual: above the line is more, below is less.")}
      legend={[[t("Higher than usual"), sw("var(--high)")], [t("Lower than usual"), sw("var(--low)")]]}>
      <BarSeries dates={dates} values={vals} min={ENERGY_MIN} max={ENERGY_MAX} height={96} ticks={[[3, t("high")], [0, t("usual")], [-3, t("low")]]} color={(v) => (v > 0 ? "var(--high)" : "var(--low)")} label={t("Energy each day, below or above your usual")} />
    </ChartCard>
  );
}
