/**
 * Meals and dose schedule: any number of meals and doses, each dose at a time or tied to a meal,
 * every day or only some days.
 *
 * Built-in ids keep the original storage so older data, backups and the Excel row stay as they were:
 *   doses  "am" / "noon" / "pm"         -> r.am, r.amStatus, r.noonOn ...  (Excel G, H, AB, U, V, AC)
 *   doses  "b1" / "a1" / "b2" / "a2"    -> r.mp (before/after-meal pills) (Excel AD, one combined status)
 *   meals  "m1" / "m2"                  -> r.meal1, r.meal2                 (Excel Q, R)
 * Anything you add yourself is stored in r.doses / r.dueOn / r.meals and kept in the backup's restore column.
 *
 * The Excel row follows the time of day, not the ids, so any schedule fills it (see excelScheduleCells):
 *   doses before 11:00 -> Morning meds (G, U), 11:00-17:00 -> Noon meds (AB, AC), from 17:00 -> Evening meds (H, V),
 *   meal-tied doses -> AD, the first two meals in your list -> Q, R.
 */
import { toMinutes } from "./dates";
import type { DayRecord, DoseStatus, MealPillKey, MealPillsStatus, Settings } from "./types";

export type MealRel = "before" | "after";

export interface MealSlot { id: string; name: string; time?: string }

export interface DoseSlot {
  id: string;
  name: string;
  time?: string; // usual time; empty when tied to a meal
  meal?: { id: string; rel: MealRel }; // "before / after <meal>"
  days: "daily" | "some"; // "some": Today asks whether it's due that day
}

export interface Schedule { meals: MealSlot[]; doses: DoseSlot[] }

export interface DoseLog { t?: string; st?: DoseStatus }

export const MAX_MEALS = 5;
export const MAX_DOSES = 10;

const TIME_DOSES = ["am", "noon", "pm"] as const;
type TimeDoseId = (typeof TIME_DOSES)[number];
const PILL_IDS: MealPillKey[] = ["b1", "a1", "b2", "a2"];
const isTimeDose = (id: string): id is TimeDoseId => (TIME_DOSES as readonly string[]).includes(id);
const isPill = (id: string): id is MealPillKey => (PILL_IDS as string[]).includes(id);


/** The schedule from Settings, or (for data saved before schedules existed) the one implied by the old settings. */
export function scheduleOf(s: Settings): Schedule {
  return s.schedule ?? legacySchedule(s);
}

export function legacySchedule(s: Pick<Settings, "amTime" | "pmTime" | "noonTime" | "mealPills">): Schedule {
  const pill = (id: MealPillKey, name: string, meal: string, rel: MealRel): DoseSlot => ({ id, name, meal: { id: meal, rel }, days: "daily" });
  const pills: DoseSlot[] = [
    pill("b1", "Before 1st meal", "m1", "before"), pill("a1", "After 1st meal", "m1", "after"),
    pill("b2", "Before 2nd meal", "m2", "before"), pill("a2", "After 2nd meal", "m2", "after"),
  ].filter((d) => s.mealPills?.[d.id as MealPillKey]);
  return {
    meals: [{ id: "m1", name: "First meal" }, { id: "m2", name: "Second meal" }],
    doses: [
      { id: "am", name: "Morning dose", time: s.amTime, days: "daily" },
      { id: "noon", name: "Noon dose", time: s.noonTime, days: "some" },
      { id: "pm", name: "Evening / night dose", time: s.pmTime, days: "daily" },
      ...pills,
    ],
  };
}

/** Keeps the old settings in step, so anything still reading them (and older app versions restoring a backup) agrees. */
export function legacyFields(sc: Schedule): Pick<Settings, "amTime" | "pmTime" | "noonTime" | "mealPills"> {
  const time = (id: string, fallback: string) => sc.doses.find((d) => d.id === id)?.time ?? fallback;
  const has = (id: MealPillKey) => sc.doses.some((d) => d.id === id);
  return {
    amTime: time("am", "08:00"), pmTime: time("pm", "21:30"), noonTime: time("noon", "13:00"),
    mealPills: { b1: has("b1"), a1: has("a1"), b2: has("b2"), a2: has("a2") },
  };
}

// ---- per-day accessors --------------------------------------------------------------------

export function doseLog(r: DayRecord | undefined, id: string): DoseLog {
  if (!r) return {};
  if (isTimeDose(id)) return { t: r[id], st: r[`${id}Status`] };
  if (isPill(id)) { const v = r.mp?.[id]; return v === undefined ? {} : { st: v ? "Taken" : "Missed" }; }
  return r.doses?.[id] ?? {};
}

/** Writes a dose result; null clears it. Meal pills only keep taken / not taken (as before). */
export function setDoseLog(r: DayRecord, id: string, log: DoseLog | null): void {
  if (isTimeDose(id)) {
    if (log?.t) r[id] = log.t; else delete r[id];
    if (log?.st) r[`${id}Status`] = log.st; else delete r[`${id}Status`];
    return;
  }
  if (isPill(id)) {
    const mp = { ...(r.mp ?? {}) };
    if (!log?.st || log.st === "None due") delete mp[id]; else mp[id] = log.st !== "Missed";
    if (Object.keys(mp).length) r.mp = mp; else delete r.mp;
    return;
  }
  const doses = { ...(r.doses ?? {}) };
  if (log && (log.t || log.st)) doses[id] = { ...(log.t ? { t: log.t } : {}), ...(log.st ? { st: log.st } : {}) };
  else delete doses[id];
  if (Object.keys(doses).length) r.doses = doses; else delete r.doses;
}

/** Whether a dose is due on this day. "some days" doses are due only when switched on for that day. */
export function isDue(r: DayRecord | undefined, d: DoseSlot): boolean {
  if (d.days === "daily") return true;
  return d.id === "noon" ? !!r?.noonOn : !!r?.dueOn?.[d.id];
}

export function setDue(r: DayRecord, d: DoseSlot, on: boolean): void {
  if (d.id === "noon") r.noonOn = on;
  else r.dueOn = { ...(r.dueOn ?? {}), [d.id]: on };
  if (!on) setDoseLog(r, d.id, null);
}

export function mealTime(r: DayRecord | undefined, id: string): string | undefined {
  if (id === "m1") return r?.meal1;
  if (id === "m2") return r?.meal2;
  return r?.meals?.[id];
}

export function setMealTime(r: DayRecord, id: string, tm: string | null): void {
  if (id === "m1" || id === "m2") {
    const k = id === "m1" ? "meal1" : "meal2";
    if (tm) r[k] = tm; else delete r[k];
    return;
  }
  const meals = { ...(r.meals ?? {}) };
  if (tm) meals[id] = tm; else delete meals[id];
  if (Object.keys(meals).length) r.meals = meals; else delete r.meals;
}

// ---- rules --------------------------------------------------------------------------------

/** Usual time of a dose: its own time, or (for meal-tied doses) the meal's usual time. */
export function usualOf(d: DoseSlot, sc: Schedule): string | undefined {
  return d.time ?? (d.meal ? sc.meals.find((m) => m.id === d.meal!.id)?.time : undefined);
}

export type DaySection = "morning" | "day" | "evening";

/** Where a dose shows on Today: meal-tied doses next to the meals; others by usual time (before 11:00, before 17:00, later). */
export function sectionOf(d: DoseSlot): DaySection {
  if (d.meal || !d.time) return "day";
  const m = toMinutes(d.time);
  return m < 11 * 60 ? "morning" : m < 17 * 60 ? "day" : "evening";
}

/** "Late" when taken more than lateMin after the usual time; early counts as on time. Doses without a usual time are on time. */
export function statusFor(usual: string | undefined, taken: string, lateMin: number): DoseStatus {
  if (!usual) return "Taken";
  let diff = toMinutes(taken) - toMinutes(usual);
  if (diff < -720) diff += 1440;
  return diff > lateMin ? "Late" : "Taken";
}

/**
 * One Excel status for all meal-tied doses of the day: "" until one is tapped, then
 * All taken / Some missed / All missed, where an untapped dose counts as not taken (same rule as before schedules).
 */
export function mealDosesStatus(r: DayRecord, sc: Schedule): MealPillsStatus {
  const list = sc.doses.filter((d) => d.meal && isDue(r, d));
  if (!list.length) return "None due";
  const logs = list.map((d) => doseLog(r, d.id).st);
  if (logs.every((st) => st === undefined)) return "";
  const taken = logs.filter((st) => st === "Taken" || st === "Late").length;
  if (taken === list.length) return "All taken";
  if (taken === 0) return "All missed";
  return "Some missed";
}

/** "Took my dose": the due, not-yet-logged dose whose usual time is closest to now. */
export function pickDoseSlot(r: DayRecord | undefined, sc: Schedule, now: string): DoseSlot | null {
  const open = sc.doses.filter((d) => isDue(r, d) && !doseLog(r, d.id).st && usualOf(d, sc));
  if (!open.length) return null;
  const dist = (d: DoseSlot) => { const x = Math.abs(toMinutes(now) - toMinutes(usualOf(d, sc)!)); return Math.min(x, 1440 - x); };
  return [...open].sort((a, b) => dist(a) - dist(b))[0];
}

export const newSlotId = (prefix: "d" | "m") => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

// ---- Excel ---------------------------------------------------------------------------------

/** The Excel column a dose ends up in, by when it's taken. */
export function excelColumnOf(d: DoseSlot): string {
  if (d.meal) return "Before / after meal pills";
  return { morning: "Morning meds", day: "Noon meds", evening: "Evening / night meds" }[sectionOf(d)];
}

const WORST: DoseStatus[] = ["Missed", "Late", "Taken"];

/** One status and time for all doses due in a part of the day. With one dose it is just that dose. */
function combined(r: DayRecord, doses: DoseSlot[]): { due: boolean; st: string; t: string } {
  const due = doses.filter((d) => isDue(r, d));
  const logs = due.map((d) => doseLog(r, d.id)).filter((l) => l.st && l.st !== "None due");
  const st = WORST.find((w) => logs.some((l) => l.st === w)) ?? "";
  const t = logs.map((l) => l.t).filter((x): x is string => !!x).sort()[0] ?? "";
  return { due: due.length > 0, st, t };
}

export interface ExcelScheduleCells { G: string; H: string; U: string; V: string; AB: string; AC: string; AD: MealPillsStatus; Q: string; R: string }

export function excelScheduleCells(r: DayRecord, sc: Schedule): ExcelScheduleCells {
  const timed = (part: DaySection) => combined(r, sc.doses.filter((d) => !d.meal && d.time && sectionOf(d) === part));
  const am = timed("morning"), noon = timed("day"), pm = timed("evening");
  const [m1, m2] = sc.meals;
  return {
    G: am.st, U: am.t, H: pm.st, V: pm.t,
    AB: noon.due ? noon.st : "None due", AC: noon.due ? noon.t : "",
    AD: mealDosesStatus(r, sc),
    Q: m1 ? mealTime(r, m1.id) ?? "" : "", R: m2 ? mealTime(r, m2.id) ?? "" : "",
  };
}
