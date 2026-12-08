/** One-line summaries shown on the collapsed Today sections. Pure: data in, text out. */
import { hm } from "../../domain/dates";
import { worstPanic } from "../../domain/anxiety";
import { dayLC } from "../../domain/mood";
import { LC_LEVELS } from "../../domain/bipolar";
import { dayAnxiety } from "../../domain/anxiety";
import { isOn } from "../../domain/profile";
import { doseLog, isDue, scheduleOf, sectionOf } from "../../domain/schedule";
import type { DaySection } from "../../domain/schedule";
import { WALK_LEVELS } from "../../domain/signals";
import type { DayRecord, Settings } from "../../domain/types";
import { t } from "../../i18n";

/** "dose 08:05 ✓" for one dose, "doses 1 / 2" for several, "" when the section has none due. */
export function dosesText(r: DayRecord, s: Settings, section: DaySection): string {
  const due = scheduleOf(s).doses.filter((d) => !d.meal && sectionOf(d) === section && isDue(r, d));
  if (!due.length) return "";
  if (due.length === 1) {
    const log = doseLog(r, due[0].id);
    if (log.t) return t("dose {time} ✓", { time: log.t });
    return log.st ? `${t("dose")} ${t(log.st).toLowerCase()}` : t("dose not logged yet");
  }
  const done = due.filter((d) => doseLog(r, d.id).st).length;
  return t("doses {n} / {m}", { n: done, m: due.length });
}

export function sectionSummaries(r: DayRecord, s: Settings, sm: number | null, water: string, coffee: string): Record<DaySection, string> {
  const join = (xs: (string | false | undefined)[]) => xs.filter(Boolean).join(" · ");
  const evening = join([
    isOn(s, "mood") && r.energy != null && `${t("energy")} ${r.energy > 0 ? "+" : ""}${r.energy}`,
    isOn(s, "anxiety") && (r.anxAvg != null ? `${t("anxiety")} ${r.anxAvg}–${r.anx ?? r.anxAvg}` : r.anx != null && `${t("anxiety")} ${dayAnxiety(r).peak}/10`),
    isOn(s, "mood") && (() => { const lc = dayLC(r); return lc ? `↓${t(LC_LEVELS[lc.down].word).toLowerCase()} ↑${t(LC_LEVELS[lc.up].word).toLowerCase()}` : ""; })(),
    isOn(s, "anxiety") && worstPanic(r) != null && t(r.panics!.length === 1 ? "{n} panic attack logged" : "{n} panic attacks logged", { n: r.panics!.length }),
    dosesText(r, s, "evening"),
  ]);
  return {
    morning: join([
      sm == null ? t("Sleep not logged") : t("Last night {h}", { h: hm(sm) }),
      t("woke {n}×", { n: r.wakeups ?? 0 }) + (r.quality ? " · " + t("quality {q}", { q: r.quality }) : ""),
      dosesText(r, s, "morning"),
    ]),
    day: join([
      isOn(s, "fluids") && `${t("Water")} ${water}`,
      isOn(s, "fluids") && t("peed {n}", { n: r.pees ?? 0 }),
      isOn(s, "coffee") && `${t("coffee")} ${coffee}`,
      isOn(s, "naps") && !!r.naps?.length && t(r.naps.length > 1 ? "{n} naps" : "{n} nap", { n: r.naps.length }),
      isOn(s, "walk") && (r.walkLvl != null ? `${t("walk")} ${t(WALK_LEVELS[r.walkLvl]).toLowerCase()}` : r.walk ? `${t("walk")} ${t(r.walk === "Y" ? "yes" : "no")}` : ""),
      dosesText(r, s, "day"),
    ]) || t("Nothing logged yet for this day."),
    evening: evening || t("Going to bed now, then a few questions about the day"),
  };
}
