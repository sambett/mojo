import { WALK_LEVELS } from "../../../domain/signals";
import { mean } from "../../../domain/stats";
import type { DayRecord } from "../../../domain/types";
import { t } from "../../../i18n";
import { BarSeries } from "../parts/BarSeries";
import { ChartCard } from "../parts/ChartCard";
import type { Days } from "./layout";

/** Daylight in hours: typed minutes or hours, or the older ranges (taken at their middle). */
const DAYLIGHT_MID = [0, 0.1, 0.6, 1.5];
const daylightHours = (r: DayRecord | undefined) => (r?.dayMin != null ? r.dayMin / 60 : r?.dayLvl != null ? DAYLIGHT_MID[r.dayLvl] : null);
const walkLevel = (r: DayRecord | undefined) => (r?.walkLvl != null ? r.walkLvl : r?.walk ? (r.walk === "Y" ? 2 : 0) : null);

/** Walk or exercise, and daylight outdoors: both steady the body clock. */
export function ActivityChart({ dates, days, walk, daylight }: { dates: string[]; days: Days; walk: boolean; daylight: boolean }) {
  const w = dates.map((d) => walkLevel(days[d]));
  const l = dates.map((d) => daylightHours(days[d]));
  const walked = w.filter((v) => (v ?? 0) > 0).length;
  const lAvg = mean(l.filter((v): v is number => v != null));
  return (
    <ChartCard title={walk && daylight ? t("Walk and daylight") : walk ? t("Walk or exercise") : t("Daylight outdoors")}
      hint={t("Moving and getting light, especially in the morning, help keep sleep and mood steady.")}>
      {walk && (
        <>
          <div className="between s13"><strong>{t("Walk or exercise")}</strong><span className="muted">{t("{n} of {m} days", { n: walked, m: dates.length })}</span></div>
          <BarSeries dates={dates} values={w} max={WALK_LEVELS.length - 1} height={60} ticks={[[4, t("1 h+")], [2, "15–30"], [0, t("none")]]} color={() => "var(--accent)"} label={t("Walk each day, from none to over an hour")} />
        </>
      )}
      {daylight && (
        <>
          <div className="between s13" style={{ paddingTop: walk ? 6 : 0, borderTop: walk ? "1px solid var(--divider)" : 0 }}>
            <strong>{t("Daylight outdoors")}</strong><span className="muted">{lAvg == null ? "–" : t("avg {h} h a day", { h: lAvg.toFixed(1) })}</span>
          </div>
          <BarSeries dates={dates} values={l} max={4} height={60} ticks={[[4, "4 h"], [1, "1 h"], [0, "0"]]} color={(v) => (v >= 1 ? "var(--accent)" : "var(--bar)")} label={t("Hours of daylight outdoors each day")} />
        </>
      )}
    </ChartCard>
  );
}
