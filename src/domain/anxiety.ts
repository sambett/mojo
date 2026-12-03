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

export interface PanicStats {
  count: number; days: number; avgPeak: number | null; avgMin: number | null;
  leftShare: number | null; // share of attacks where you left, among those answered
  topSymptoms: [id: string, n: number][]; // most frequent first
  byPart: { morning: number; day: number; evening: number; night: number };
  avoidedDays: number; worryAvgMin: number | null;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Panic attack, avoidance and worry figures over a set of days. Pure, so charts and tests share it. */
export function panicStats(days: Record<string, DayRecord | undefined>, dates: string[]): PanicStats {
  const list = dates.flatMap((d) => days[d]?.panics ?? []);
  const sym = new Map<string, number>();
  list.forEach((p) => p.symptoms?.forEach((s) => sym.set(s, (sym.get(s) ?? 0) + 1)));
  const answered = list.filter((p) => p.left != null);
  const part = (t: string) => { const h = Number(t.slice(0, 2)); return h < 6 ? "night" : h < 12 ? "morning" : h < 18 ? "day" : "evening"; };
  const byPart = { morning: 0, day: 0, evening: 0, night: 0 };
  list.forEach((p) => byPart[part(p.t)]++);
  return {
    count: list.length,
    days: dates.filter((d) => days[d]?.panics?.length).length,
    avgPeak: avg(list.map((p) => p.peak)),
    avgMin: avg(list.filter((p) => p.min != null).map((p) => p.min!)),
    leftShare: answered.length ? answered.filter((p) => p.left).length / answered.length : null,
    topSymptoms: [...sym.entries()].sort((a, b) => b[1] - a[1]),
    byPart,
    avoidedDays: dates.filter((d) => days[d]?.avoided).length,
    worryAvgMin: avg(dates.map((d) => days[d]?.worryMin).filter((v): v is number => v != null)),
  };
}
