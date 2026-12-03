import { ANX_MAX, severityWord, worstPanic } from "../../../domain/anxiety";
import { mean } from "../../../domain/stats";
import { t } from "../../../i18n";
import { BarSeries } from "../parts/BarSeries";
import { ChartCard, sw } from "../parts/ChartCard";
import type { Days } from "./layout";

const fill = (v: number) => (v >= 7 ? "var(--warn)" : v >= 4 ? "var(--accent)" : "var(--bar)");

/** Highest anxiety each day (0–10), with a dot above days that had a panic attack. */
export function AnxietyChart({ dates, days }: { dates: string[]; days: Days }) {
  const vals = dates.map((d) => days[d]?.anx ?? null);
  const marks = dates.map((d) => worstPanic(days[d]) != null);
  const avg = mean(vals.filter((v): v is number => v != null));
  const panicDays = marks.filter(Boolean).length;
  const stat = (avg == null ? t("not logged yet") : `${t("avg")} ${avg.toFixed(1)} · ${t(severityWord(Math.round(avg)))}`)
    + (panicDays ? ` · ${t(panicDays === 1 ? "{n} day with panic" : "{n} days with panic", { n: panicDays })}` : "");
  return (
    <ChartCard title={t("Anxiety")} stat={stat} legend={[
      [t("0–3 mild"), sw("var(--bar)")], [t("4–6 moderate"), sw("var(--accent)")], [t("7+ severe"), sw("var(--warn)")],
      ...(panicDays ? [[t("Panic attack"), sw("var(--warn)", true)] as [string, JSX.Element]] : []),
    ]}>
      <BarSeries dates={dates} values={vals} max={ANX_MAX} refs={[4, 7]} marks={marks} color={fill} label={t("Highest anxiety each day, 0 to 10, dots mark panic attacks")} />
    </ChartCard>
  );
}
