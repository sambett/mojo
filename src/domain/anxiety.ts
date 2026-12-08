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
  blue?: "yes" | "no" | "unsure"; // came out of the blue (unexpected)?
  trigger?: string; // id from PANIC_TRIGGERS
  did?: string[]; // what you did, ids from PANIC_RESPONSES
}

/** Kinds of anxiety the anxiety profile covers. They decide which daily items and charts show. */
export type AnxType = "gad" | "panic" | "social";
export const ANX_TYPES: [AnxType, string, string][] = [
  ["gad", "Worry", "Worry time, tension and other body symptoms"],
  ["panic", "Panic", "Panic attacks, fear of the next one, avoiding places or sensations"],
  ["social", "Social", "Feared social situations faced or avoided, going over it afterwards"],
];
export const DEFAULT_ANX_TYPES: AnxType[] = ["gad", "panic"];
export const anxTypesOf = (s: { anxTypes?: AnxType[] }): AnxType[] => (s.anxTypes?.length ? s.anxTypes : DEFAULT_ANX_TYPES);

/** An as-needed (PRN) dose: what, how much, when, why, and anxiety before and after (0..10). */
export interface Prn {
  id: string;
  t: string; // "HH:MM"
  med: string;
  dose?: string; // as typed, e.g. "0.5 mg"
  reason?: string; // id from PRN_REASONS
  before?: number; // 0..10
  after?: number; // 0..10, rated 30–60 min later
}
export const PRN_REASONS: [string, string][] = [["anxiety", "Anxiety"], ["panic", "Panic attack"], ["sleep", "Sleep"], ["agitation", "Agitation"], ["other", "Other"]];

/** One exposure practice: facing a feared situation on purpose. Distress 0..100 at the start, peak and end. */
export interface Exposure {
  id: string;
  t: string; // "HH:MM"
  task: string;
  planned?: boolean;
  start?: number; // 0..100
  peak?: number;
  end?: number;
  min?: number; // how long, minutes
  stayed?: boolean; // stayed until the distress came down
}

/** What was avoided because of anxiety: situations, and sensations that feel like panic. */
export const AVOID_SITUATIONS: [string, string][] = [
  ["transport", "Public transport"], ["crowds", "Crowds or shops"], ["alone", "Being alone"], ["driving", "Driving"],
  ["social", "Social events"], ["work", "Work or study tasks"], ["far", "Going far from home"],
];
export const AVOID_SENSATIONS: [string, string][] = [
  ["exercise", "Exercise"], ["coffee", "Coffee"], ["heat", "Heat or hot showers"], ["films", "Scary or exciting films"],
];
export const SAFETY: [string, string][] = [
  ["pills", "Carried my as-needed pill"], ["companion", "Went only with someone"], ["exit", "Sat near the exit"],
  ["pulse", "Checked my pulse or breathing"], ["phone", "Kept busy on my phone"], ["reassure", "Asked for reassurance"],
];
export const BODY_SYMPTOMS: [string, string][] = [
  ["tension", "Muscle tension"], ["heart", "Racing heart"], ["gut", "Stomach or gut"], ["restless", "Restless"], ["tired", "Tired easily"],
];
export const ANTIC_LEVELS = ["None", "Under a quarter of the day", "A quarter to half", "More than half"] as const;
export const IMPAIR_LEVELS = ["Not at all", "A little", "Somewhat", "A lot", "Could not do it"] as const;

/** Sets the evening anxiety ratings. The peak can't be lower than the average; `anx` stays the day's peak (charts, backup). */
export function setAnxietyDay(r: DayRecord, avg: number | null | undefined, peak: number | null | undefined): void {
  if (avg !== undefined) { if (avg == null) delete r.anxAvg; else r.anxAvg = avg; }
  if (peak !== undefined) { if (peak == null) delete r.anx; else r.anx = peak; }
  if (r.anxAvg != null && r.anx != null && r.anx < r.anxAvg) {
    if (peak !== undefined && peak != null) r.anxAvg = r.anx; else r.anx = r.anxAvg;
  }
}

/** The day's anxiety: average and peak. Older days with only check-ins use their mean and highest. */
export function dayAnxiety(r: DayRecord | undefined): { avg: number | null; peak: number | null } {
  if (!r) return { avg: null, peak: null };
  const checks = r.anxChecks ?? [];
  const avg = r.anxAvg ?? (checks.length ? checks.reduce((a, c) => a + c.v, 0) / checks.length : null);
  return { avg, peak: r.anx ?? (checks.length ? Math.max(...checks.map((c) => c.v)) : null) ?? avg };
}

/** Full attack = 4 or more symptoms; fewer is a limited-symptom attack (DSM wording). Shown as a count, not a judgement. */
export const FULL_ATTACK_MIN = 4;

export const ANX_MAX = 10;

/** 0 none · 1–3 mild · 4–6 moderate · 7–9 severe · 10 extreme. Used for anxiety and panic peaks. */
export function severityWord(v: number): string {
  if (v <= 0) return "None";
  if (v <= 3) return "Mild";
  if (v <= 6) return "Moderate";
  if (v <= 9) return "Severe";
  return "Extreme";
}

/** The 13 symptoms of the Panic Attack Record / DSM list. `control` covered "losing control or dying" in older entries. */
export const PANIC_SYMPTOMS: [string, string][] = [
  ["heart", "Racing heart"], ["sweating", "Sweating"], ["shaking", "Shaking"], ["breath", "Short of breath"],
  ["choking", "Choking feeling"], ["chest", "Chest pain or tightness"], ["nausea", "Nausea"], ["dizzy", "Dizzy or faint"],
  ["chills", "Chills or hot flushes"], ["numb", "Numbness or tingling"], ["unreal", "Felt unreal or detached"],
  ["control", "Fear of losing control"], ["dying", "Fear of dying"],
];
export const PANIC_TRIGGERS: [string, string][] = [
  ["none", "Nothing I know of"], ["place", "A place or situation"], ["body", "A body sensation"], ["thought", "A worry or thought"],
  ["people", "Other people"], ["caffeine", "Coffee or energy drink"], ["sleep", "Little sleep"],
];
export const PANIC_RESPONSES: [string, string][] = [
  ["stayed", "Stayed"], ["left", "Left"], ["breathing", "Slow breathing"], ["prn", "Took an as-needed pill"], ["called", "Called someone"],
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

/** Generic add-or-replace for a day's event lists (PRN doses, exposures), kept in time order. */
export function upsertEvent<T extends { id: string; t: string }>(list: T[] | undefined, e: T): T[] {
  return byTime([...(list ?? []).filter((x) => x.id !== e.id), e]);
}
export function dropEvent<T extends { id: string }>(list: T[] | undefined, id: string): T[] | undefined {
  const next = (list ?? []).filter((x) => x.id !== id);
  return next.length ? next : undefined;
}
export const newEventId = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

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
  blue: number; // attacks that came out of the blue
  full: number; // attacks with 4+ symptoms ticked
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
    avoidedDays: dates.filter((d) => days[d]?.avoided || days[d]?.avoidTags?.length).length,
    blue: list.filter((p) => p.blue === "yes").length,
    full: list.filter((p) => (p.symptoms?.length ?? 0) >= FULL_ATTACK_MIN).length,
    worryAvgMin: avg(dates.map((d) => days[d]?.worryMin).filter((v): v is number => v != null)),
  };
}
