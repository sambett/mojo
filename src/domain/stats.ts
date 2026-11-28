/** Numbers behind the Charts page. Pure functions so they can be tested and reused later by the models. */
import { addDays } from "./dates";
import { sleepMinutes } from "./rules";
import type { DayRecord } from "./types";

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function lastDates(end: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

/** Your usual sleep: average hours over the 28 nights up to `end`. Needs at least 7 nights to be used for flags. */
export function usualSleep(days: Record<string, DayRecord>, end: string): { hours: number | null; nights: number } {
  const hrs = lastDates(end, 28).map((d) => sleepMinutes(days[d])).filter((m): m is number => m != null).map((m) => m / 60);
  return { hours: mean(hrs), nights: hrs.length };
}

/** A short night is 2+ hours under your usual (the early sign of hypomania reported in the research). */
export function isShortNight(hours: number, usual: { hours: number | null; nights: number }, threshold = 2): boolean {
  return usual.hours != null && usual.nights >= 7 && hours <= usual.hours - threshold;
}
