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
