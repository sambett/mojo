import { signsList } from "../../../domain/signals";
import { SIGNS_COVERED, SIGNS_COVERED_BY_FLUIDS } from "../../../domain/bipolar";
import { isOn } from "../../../domain/profile";
import type { Pole } from "../../../domain/signals";
import { lastDates } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import { t } from "../../../i18n";
import { ChartCard, sw } from "../parts/ChartCard";
import { Dot, DotGrid, Empty } from "../parts/DotGrid";
import type { Days } from "./layout";

const POLE_COLOR: Record<Pole, string> = { up: "var(--high)", down: "var(--low)", other: "var(--accent)" };

/** Which early signs you answered "yes" to, last 7 days. Several in a row is worth telling your psychiatrist. */
export function SignsChart({ days, end }: { days: Days; end: string }) {
  const { data } = useMojo();
  const d7 = lastDates(end, 7);
  const covered: string[] = [...SIGNS_COVERED, ...(isOn(data.settings, "fluids") ? SIGNS_COVERED_BY_FLUIDS : [])];
  const signs = signsList(data.settings.signs).filter((s) => s.on && (!covered.includes(s.id) || d7.some((d) => days[d]?.signs?.[s.id])));
  const yes = d7.reduce((n, d) => n + signs.filter((s) => days[d]?.signs?.[s.id]).length, 0);
  return (
    <ChartCard title={t("Early signs")} stat={t("{n} yes this week", { n: yes })}
      hint={t("Your own early signs, last 7 days.")}
      legend={[[t("Going up"), sw(POLE_COLOR.up, true)], [t("Going down"), sw(POLE_COLOR.down, true)], [t("Either"), sw(POLE_COLOR.other, true)]]}>
      <DotGrid dates={d7} labelW={130} rows={signs.map((s) => ({
        key: s.id, label: t(s.label),
        cells: d7.map((d) => {
          const v = days[d]?.signs?.[s.id];
          return v ? <Dot color={POLE_COLOR[s.pole]} title={t("Yes")} /> : v === false ? <Dot color="var(--bar-off)" size={8} title={t("No")} /> : <Empty />;
        }),
      }))} />
    </ChartCard>
  );
}
