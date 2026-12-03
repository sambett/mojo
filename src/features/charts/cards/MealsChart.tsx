import { toMinutes } from "../../../domain/dates";
import { mealTime, scheduleOf } from "../../../domain/schedule";
import { lastDates, mean } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import { t } from "../../../i18n";
import { ChartCard } from "../parts/ChartCard";
import { Dot, DotGrid, Empty } from "../parts/DotGrid";
import type { Days } from "./layout";

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;

/** Which meals you logged in the last week, and their average time. Regular meals help a regular rhythm. */
export function MealsChart({ days, end }: { days: Days; end: string }) {
  const { data } = useMojo();
  const d7 = lastDates(end, 7);
  const meals = scheduleOf(data.settings).meals;
  return (
    <ChartCard title={t("Meals")} stat={t("last 7 days")}>
      <DotGrid dates={d7} rows={meals.map((m) => {
        const times = d7.map((d) => mealTime(days[d], m.id));
        const avg = mean(times.filter((x): x is string => !!x).map(toMinutes));
        return {
          key: m.id, label: `${t(m.name)}${avg == null ? "" : ` ~${clock(avg)}`}`,
          cells: times.map((x) => (x ? <Dot color="var(--accent)" title={x} /> : <Empty />)),
        };
      })} />
    </ChartCard>
  );
}
