/**
 * Anxiety module: "anxiety now" check-ins (0..10) and a panic attack log.
 * The day's anxiety (`anx`) is the highest check-in, so charts and the backup have one number per day.
 */
import { byTime } from "./checkins";
import type { DayRecord } from "./types";

export interface AnxCheck { t: string; v: number } // "HH:MM", 0..10

export type { DurationUnit } from "./duration";
import type { DurationUnit } from "./duration";

export interface Panic {
  id: string;
  t: string; // "HH:MM" it started
  peak: number; // worst moment, 1..10
  min?: number; // how long it lasted, in minutes
  unit?: DurationUnit; // how the duration was typed
  symptoms?: string[]; // ids from PANIC_SYMPTOMS
  where?: string; // situation, free text
  left?: boolean; // left or escaped the situation
}

export const ANX_MAX = 10;

/** 0 none · 1–3 mild · 4–6 moderate · 7–9 severe · 10 extreme. Used for anxiety and panic peaks. */
export function severityWord(v: number): string {
  if (v <= 0) return "None";
  if (v <= 3) return "Mild";
  if (v <= 6) return "Moderate";
  if (v <= 9) return "Severe";
  return "Extreme";
}

export const PANIC_SYMPTOMS: [string, string][] = [
  ["heart", "Racing heart"], ["breath", "Short of breath"], ["chest", "Chest pain or tightness"], ["dizzy", "Dizzy or faint"],
  ["shaking", "Shaking"], ["sweating", "Sweating"], ["nausea", "Nausea"], ["numb", "Numbness or tingling"],
  ["unreal", "Felt unreal or detached"], ["control", "Fear of losing control or dying"],
];

/** Keeps the day's anxiety in step with its check-ins. With no check-ins left, the value is cleared. */
export function syncAnxiety(r: DayRecord): void {
  if (r.anxChecks?.length) {
    r.anxChecks = byTime(r.anxChecks);
    r.anx = Math.max(...r.anxChecks.map((c) => c.v));
  } else if (r.anxChecks) {
    delete r.anxChecks;
    delete r.anx;
  }
}

export function addOrReplacePanic(r: DayRecord, p: Panic): void {
  r.panics = byTime([...(r.panics ?? []).filter((x) => x.id !== p.id), p]);
}

export function removePanic(r: DayRecord, id: string): void {
  r.panics = (r.panics ?? []).filter((x) => x.id !== id);
  if (!r.panics.length) delete r.panics;
}

export const worstPanic = (r: DayRecord | undefined) => (r?.panics?.length ? Math.max(...r.panics.map((p) => p.peak)) : null);
