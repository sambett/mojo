/**
 * Mood as two separate ratings: "down" (depression) and "up" (elevation), 0..5 each,
 * logged as check-ins through the day. A single −5..+5 number can't show a mixed state;
 * two ratings can. The Excel "Mood" column (−5..+5) is still filled in, from the day's check-ins.
 */
import type { DayRecord, MoodCheck } from "./types";
import { t } from "../i18n";

export const MOOD_LEVELS = ["None", "Slight", "Mild", "Moderate", "Strong", "Severe"] as const;

/** Both ratings at 2 (mild) or more on the same day counts as mixed. */
export const MIXED_MIN = 2;

export interface DownUp { down: number; up: number }

/** The day's ratings: the highest "down" and the highest "up" of its check-ins. Older days with only a −5..+5 mood are split by sign. */
export function dayDownUp(r: DayRecord | undefined): DownUp | null {
  if (!r) return null;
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
    delete r.mood;
  }
}

/**
 * Which check-in a tap edits: the latest one if it is less than `windowMin` minutes old,
 * otherwise a new one is started. That keeps the usual daily log to a single tap.
 */
export function checkToEdit(checks: MoodCheck[] | undefined, now: string, windowMin = 120): number {
  if (!checks?.length) return -1;
  const toM = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const last = checks.length - 1;
  const age = toM(now) - toM(checks[last].t);
  return age >= 0 && age < windowMin ? last : -1;
}

export function moodSummary(du: DownUp | null): string {
  if (!du) return t("not set");
  if (!du.down && !du.up) return t("steady");
  const parts = [du.down ? `${t("down")} ${du.down}` : "", du.up ? `${t("up")} ${du.up}` : ""].filter(Boolean);
  return parts.join(" · ") + (isMixed(du) ? ` (${t("mixed")})` : "");
}
