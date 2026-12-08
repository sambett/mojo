/** The "what's in this row" list on Send. Pure and tracker-aware: hidden trackers don't show and don't count as missing. */
import { hm } from "../../domain/dates";
import { BODY_SYMPTOMS, worstPanic } from "../../domain/anxiety";
import { ACTIVATION, IRRIT_LEVELS, LC_LEVELS, LITHIUM_CHECKS } from "../../domain/bipolar";
import { formatNumber, waterLitres } from "../../domain/excel";
import { dayDownUp, moodSummary } from "../../domain/mood";

/** "Racing thoughts 2, Took risks 1" for the items above 0; "all 0" when logged and none; dash when not logged. */
const levels = (m: Record<string, number> | undefined, names: [string, string][]) =>
  !m ? DASH_ : (Object.entries(m).filter(([, v]) => v > 0).map(([k, v]) => `${t(names.find(([id]) => id === k)?.[1] ?? k)} ${v}`).join(", ") || t("all 0"));
const DASH_ = "–";
import { isOn } from "../../domain/profile";
import type { TrackerId } from "../../domain/profile";
import { moodWord, signed, sleepMinutes } from "../../domain/rules";
import { doseLog, isDue, mealDosesStatus, mealTime, scheduleOf } from "../../domain/schedule";
import { DAYLIGHT_LEVELS, ENERGY_WORDS, showDuration, signsList, STRESS_LEVELS, WALK_LEVELS } from "../../domain/signals";
import type { DayRecord, Settings } from "../../domain/types";
import { napLabel } from "../today/useActions";
import { t } from "../../i18n";

export const DASH = "–";
type Item = [label: string, value: string, tracker?: TrackerId];

export function sendItems(r: DayRecord, s: Settings, sep: "," | "."): [string, string][] {
  const sm = sleepMinutes(r);
  const sc = scheduleOf(s);
  const dose = sc.doses.map((d): Item => {
    if (!isDue(r, d)) return [d.name, t("None due")];
    const l = doseLog(r, d.id);
    return [d.name, l.st ? t(l.st) + (l.t ? " · " + l.t : "") : DASH];
  });
  const mealDoses = sc.doses.some((d) => d.meal) ? [["Meal pills (Excel)", t(mealDosesStatus(r, sc) || DASH)] as Item] : [];
  const meals = sc.meals.map((m): Item => [m.name, mealTime(r, m.id) ?? DASH, "meals"]);
  const items: Item[] = [
    ["Mood", r.mood == null ? DASH : `${t("{m} in Excel", { m: signed(r.mood) })} · ${r.lcDown != null || r.lcUp != null
      ? `${t("down")} ${t(LC_LEVELS[r.lcDown ?? 0].word).toLowerCase()}, ${t("up")} ${t(LC_LEVELS[r.lcUp ?? 0].word).toLowerCase()}`
      : r.checks?.length ? moodSummary(dayDownUp(r)) : t(moodWord(r.mood))}`, "mood"],
    ["Irritable", r.irrit == null ? DASH : t(IRRIT_LEVELS[r.irrit]), "mood"],
    ["Sped up", levels(r.act, ACTIVATION), "mood"],
    ["Unusual experiences", r.unusualExp == null ? DASH : t(r.unusualExp ? "Yes" : "No"), "mood"],
    ["Anxiety", r.anx == null ? DASH : r.anxAvg != null ? t("average {a}, worst {p}", { a: r.anxAvg, p: r.anx }) : `${r.anx} / 10`, "anxiety"],
    ["As-needed doses", !r.prn?.length ? DASH : r.prn.map((p) => `${p.t} ${p.med}${p.dose ? " " + p.dose : ""}`).join(", "), "prn"],
    ["Exposures", !r.exposures?.length ? DASH : String(r.exposures.length), "anxiety"],
    ["Body symptoms", levels(r.body, BODY_SYMPTOMS), "anxiety"],
    ["Panic attacks", !r.panics?.length ? t("None") : `${r.panics.length} · ${t("worst {v}/10", { v: worstPanic(r) ?? 0 })}`, "anxiety"],
    ["Avoided something", r.avoided == null ? DASH : t(r.avoided ? "Yes" : "No"), "anxiety"],
    ["Worry time", r.worryMin == null ? DASH : `${showDuration(r.worryMin, r.worryUnit)} ${t(r.worryUnit === "h" ? "h" : "min")}`, "anxiety"],
    ["Bedtime", r.bed ?? DASH], ["Woke up", r.wake ?? DASH], ["Sleep", sm == null ? DASH : hm(sm) + " min"],
    ["Night wake-ups", r.wakeups == null ? DASH : String(r.wakeups)], ["Sleep quality", r.quality ? t("{n} of 5", { n: r.quality }) : DASH],
    ...dose, ...mealDoses, ...meals,
    ["Screen time", r.screen ? `${r.screen} h` : DASH, "screen"],
    ["Walk", r.walkLvl != null ? t(WALK_LEVELS[r.walkLvl]) : r.walk ? t(r.walk === "Y" ? "Yes" : "No") : DASH, "walk"],
    ["Energy", r.energy == null ? DASH : `${r.energy > 0 ? "+" : ""}${r.energy} · ${t(ENERGY_WORDS[r.energy])}`, "mood"],
    ["Early signs", !r.signs ? DASH : (signsList(s.signs).filter((x) => r.signs?.[x.id]).map((x) => t(x.label)).join(", ") || t("None today")), "mood"],
    ["Stress or conflict", r.stress == null ? DASH : t(STRESS_LEVELS[r.stress])],
    ["Daylight outdoors", r.dayMin != null ? (r.dayMin === 0 ? t("None") : `${showDuration(r.dayMin, r.dayUnit)} ${t(r.dayUnit === "h" ? "h" : "min")}`) + (r.dayAM ? ` · ${t("some before noon")}` : "")
      : r.dayLvl != null ? t(DAYLIGHT_LEVELS[r.dayLvl]) : DASH, "daylight"],
    ["Water", r.glasses ? `${formatNumber(waterLitres(r.glasses, s.glassMl), sep)} L` : DASH, "fluids"],
    ["Times peed", r.pees == null ? DASH : String(r.pees), "fluids"], ["Of which at night", r.pees == null ? DASH : String(r.nightPees ?? 0), "fluids"],
    ["Body checks", levels(r.fx, LITHIUM_CHECKS), "fluids"],
    ["Period", r.period ? t("Yes") : DASH, "period"],
    ["Coffee", r.coffee == null ? DASH : t("{n} cups", { n: r.coffee }), "coffee"],
    ["Naps", r.naps?.length ? `${r.naps.length} · ${napLabel(r.naps.reduce((x, y) => x + y, 0))}` : DASH, "naps"],
    ["Unusual day", r.unusual ? t(r.unusual) : DASH],
  ];
  return items.filter(([, , tr]) => !tr || isOn(s, tr)).map(([k, v]) => [k, v]);
}
