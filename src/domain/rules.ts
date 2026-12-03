/** Pure rules: sleep length, dose timing, meal pills, night routing. No UI, no storage. */
import { addDays, toMinutes } from "./dates";
import type { DayRecord, DoseStatus, MealPillsStatus, Settings } from "./types";
import { mealDosesStatus, pickDoseSlot, scheduleOf, statusFor } from "./schedule";

/** Minutes slept, or null if bed or wake time is missing. Handles crossing midnight. */
export function sleepMinutes(r: DayRecord | undefined): number | null {
  if (!r?.bed || !r?.wake) return null;
  return (((toMinutes(r.wake) - toMinutes(r.bed)) % 1440) + 1440) % 1440;
}

/** "Late" when taken more than lateMin after the usual time; early counts as on time. */
export const doseStatus = (usual: string, taken: string, lateMin: number): DoseStatus => statusFor(usual, taken, lateMin);

/** Excel's single status for meal-tied pills (column AD). */
export const mealPillsStatus = (r: DayRecord, s: Settings): MealPillsStatus => mealDosesStatus(r, scheduleOf(s));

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

/** "Took my dose" shortcut: id of the due, not-yet-logged dose closest to now, or null. */
export const pickDose = (r: DayRecord | undefined, s: Settings, now: string): string | null => pickDoseSlot(r, scheduleOf(s), now)?.id ?? null;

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
