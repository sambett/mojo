/** Durations typed as a number plus a unit ("30" minutes, "1.5" hours), stored as whole minutes. */
export type DurationUnit = "min" | "h";

/** Reads "30", "1.5" or "1,5". Returns minutes, or null if it isn't a usable number or is above `maxMin`. */
export function parseDuration(text: string, unit: DurationUnit, maxMin = 16 * 60): number | null {
  const v = Number(text.trim().replace(",", "."));
  if (!text.trim() || !Number.isFinite(v) || v < 0) return null;
  const min = Math.round(unit === "h" ? v * 60 : v);
  return min <= maxMin ? min : null;
}

/** Shows minutes back in the unit they were typed in (90, "h" -> "1.5"). */
export function showDuration(min: number, unit: DurationUnit = "min"): string {
  return unit === "h" ? String(+(min / 60).toFixed(2)) : String(min);
}

export const toHours = (min: number) => +(min / 60).toFixed(2);
