/** Pure rules: sleep length, dose timing, meal pills, night routing. No UI, no storage. */
import { addDays, toMinutes } from "./dates";
import type { DayRecord, DoseKey, DoseStatus, MealPillKey, MealPillsStatus, Settings } from "./types";
import { MEAL_PILLS } from "./types";

/** Minutes slept, or null if bed or wake time is missing. Handles crossing midnight. */
export function sleepMinutes(r: DayRecord | undefined): number | null {
  if (!r?.bed || !r?.wake) return null;
  return (((toMinutes(r.wake) - toMinutes(r.bed)) % 1440) + 1440) % 1440;
}

export function usualTime(s: Settings, key: DoseKey): string {
  return key === "am" ? s.amTime : key === "pm" ? s.pmTime : s.noonTime;
}

/** "Late" when taken more than lateMin after the usual time; early counts as on time. */
export function doseStatus(usual: string, taken: string, lateMin: number): DoseStatus {
  let diff = toMinutes(taken) - toMinutes(usual);
  if (diff < -720) diff += 1440; // e.g. usual 23:30, taken 00:20 next day
  return diff > lateMin ? "Late" : "Taken";
}

export function activeMealPills(s: Settings): [MealPillKey, string][] {
  return MEAL_PILLS.filter(([k]) => s.mealPills[k]);
}

/** One Excel status for all meal pills of the day. "" means nothing tapped yet. */
export function mealPillsStatus(r: DayRecord, s: Settings): MealPillsStatus {
  const list = activeMealPills(s);
  if (!list.length) return "None due";
  const mp = r.mp ?? {};
  const any = list.some(([k]) => mp[k] !== undefined);
  if (!any) return "";
  const taken = list.filter(([k]) => mp[k] === true).length;
  if (taken === list.length) return "All taken";
  if (taken === 0) return "All missed";
  return "Some missed";
}

/**
 * Which day row a bedtime belongs to. A night belongs to the day you wake up:
 * going to bed at 18:00 or later goes to tomorrow's row, after midnight to today's.
 */
export function nightRowFor(bedTime: string, todayStr: string): string {
  return toMinutes(bedTime) >= 18 * 60 ? addDays(todayStr, 1) : todayStr;
}

export function moodWord(m: number | undefined): string {
  if (m == null) return "Not set yet. Tap − or + to start at 0.";
  if (m <= -4) return "Very low";
  if (m <= -2) return "Low";
  if (m === -1) return "A bit low";
  if (m === 0) return "Stable";
  if (m === 1) return "A bit up";
  if (m <= 3) return "Elevated";
  return "Very high";
}

export const signed = (n: number) => (n > 0 ? "+" : "") + n;

/**
 * "Took my dose" shortcut: the dose not logged yet today whose usual time is closest to now.
 * Noon only counts on days it's switched on. Null when every dose is already logged.
 */
export function pickDose(r: DayRecord | undefined, s: Settings, now: string): DoseKey | null {
  const keys: DoseKey[] = ["am", "pm", ...(r?.noonOn ? (["noon"] as DoseKey[]) : [])];
  const open = keys.filter((k) => !r?.[k] && !r?.[`${k}Status` as "amStatus"]);
  if (!open.length) return null;
  const dist = (k: DoseKey) => { const d = Math.abs(toMinutes(now) - toMinutes(usualTime(s, k))); return Math.min(d, 1440 - d); };
  return open.sort((a, b) => dist(a) - dist(b))[0];
}

/** Days with nothing logged in the last `window` days before today, from your first logged day on. Oldest first. */
export function gapDays(days: Record<string, DayRecord>, todayStr: string, window: number): string[] {
  const first = Object.keys(days).sort()[0];
  if (!first || window <= 0) return [];
  const out: string[] = [];
  for (let i = window; i >= 1; i--) {
    const d = addDays(todayStr, -i);
    if (d > first && !days[d]) out.push(d);
  }
  return out;
}
