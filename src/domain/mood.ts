/**
 * Mood as two separate ratings: "down" (depression) and "up" (elevation), 0..5 each,
 * logged as check-ins through the day. A single −5..+5 number can't show a mixed state;
 * two ratings can. The Excel "Mood" column (−5..+5) is still filled in, from the day's check-ins.
 */
import type { DayRecord } from "./types";
import { t } from "../i18n";

export const MOOD_LEVELS = ["None", "Slight", "Mild", "Moderate", "Strong", "Severe"] as const;

/** Both ratings at 2 (mild) or more on the same day counts as mixed. */
export const MIXED_MIN = 2;

export interface DownUp { down: number; up: number }

/**
 * Life chart (0..4, rated once in the evening) and the older 0..5 scale side by side.
 * 0..4 → 0..5: none 0, mild 2, low-moderate 3, high-moderate 4, severe 5. So the Excel Mood column and the
 * "mixed" rule (both 2 or more on 0..5 = both at least mild) keep working.
 */
const LC_TO_OLD = [0, 2, 3, 4, 5];
const OLD_TO_LC = [0, 1, 1, 2, 3, 4];
export const lcToOld = (v: number) => LC_TO_OLD[Math.max(0, Math.min(4, Math.round(v)))];
export const oldToLc = (v: number) => OLD_TO_LC[Math.max(0, Math.min(5, Math.round(v)))];

/** The day on the life chart scale, 0..4 each side: the evening rating if there is one, else worked out from older check-ins. */
export function dayLC(r: DayRecord | undefined): DownUp | null {
  if (!r) return null;
  if (r.lcDown != null || r.lcUp != null) return { down: r.lcDown ?? 0, up: r.lcUp ?? 0 };
  const old = dayDownUp(r);
  return old ? { down: oldToLc(old.down), up: oldToLc(old.up) } : null;
}

/** Saves one side of the day's life chart rating (null clears it) and keeps the Excel Mood value in step. */
export function setLC(r: DayRecord, side: "down" | "up", v: number | null): void {
  const key = side === "down" ? "lcDown" : "lcUp";
  if (v == null) delete r[key];
  else r[key] = v;
  if (r.lcDown == null && r.lcUp == null) { if (!r.checks?.length) delete r.mood; else syncMood(r); return; }
  r.mood = excelMood(dayDownUp(r)!);
}

/** Both sides above "none" on the life chart: shown as a mixed day, nothing more. */
export const isMixedLC = (x: DownUp | null) => !!x && x.down >= 1 && x.up >= 1;

/** The day's ratings on the 0..5 scale: the evening life chart rating if there is one, else the highest older check-ins. Older days with only a −5..+5 mood are split by sign. */
export function dayDownUp(r: DayRecord | undefined): DownUp | null {
  if (!r) return null;
  if (r.lcDown != null || r.lcUp != null) return { down: lcToOld(r.lcDown ?? 0), up: lcToOld(r.lcUp ?? 0) };
  if (r.checks?.length) {
    return { down: Math.max(...r.checks.map((c) => c.down)), up: Math.max(...r.checks.map((c) => c.up)) };
  }
  if (r.mood == null) return null;
  return { down: r.mood < 0 ? -r.mood : 0, up: r.mood > 0 ? r.mood : 0 };
}

/** The Excel "Mood" value: the stronger side, signed (+ for up, − for down). Equal sides give 0, and the day is tagged mixed in Notes when both are clear. */
export function excelMood(du: DownUp): number {
  if (du.up > du.down) return du.up;
  if (du.down > du.up) return -du.down;
  return 0;
}

export const isMixed = (du: DownUp | null) => !!du && du.down >= MIXED_MIN && du.up >= MIXED_MIN;

/** Text added to the Excel Notes cell on a mixed day, so it isn't lost in the single Mood number. */
export const mixedTag = (du: DownUp) => `[mixed: down ${du.down}, up ${du.up}]`;
export const MIXED_TAG_RE = /^\[mixed: down \d, up \d\]\s*/;

/** Keeps the Excel mood in step after check-ins change. With no check-ins left, the mood is cleared too. */
export function syncMood(r: DayRecord): void {
  if (r.checks && r.checks.length) {
    r.checks.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
    r.mood = excelMood(dayDownUp(r)!);
  } else {
    delete r.checks;
    if (r.lcDown == null && r.lcUp == null) delete r.mood;
    else r.mood = excelMood(dayDownUp(r)!);
  }
}

/** Kept here so older imports work; the rule lives in checkins.ts and is shared with anxiety. */
export { checkToEdit } from "./checkins";

export function moodSummary(du: DownUp | null): string {
  if (!du) return t("not set");
  if (!du.down && !du.up) return t("steady");
  const parts = [du.down ? `${t("down")} ${du.down}` : "", du.up ? `${t("up")} ${du.up}` : ""].filter(Boolean);
  return parts.join(" · ") + (isMixed(du) ? ` (${t("mixed")})` : "");
}
