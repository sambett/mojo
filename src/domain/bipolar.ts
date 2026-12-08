/**
 * Bipolar-specific daily items, from the research report "What the bipolar and anxiety profiles should track"
 * (Project doc). Mojo only records and shows these: it never adds them up into a score or a warning.
 *
 * - Life chart (NIMH-LCM style): "down" and "up" rated once a day, 0..4, by how much they got in the way.
 *   Kept apart so a mixed day shows both. See mood.ts for the Excel mapping.
 * - Irritability 0..3.
 * - Activation items 0..3 (racing thoughts, talking more, more plans, restless, spending, risk), like the ISS activation subscale.
 * - "Unusual experiences" yes/no (seeing/hearing things, unusual beliefs): shown on the chart as a mark, never interpreted.
 * - Social rhythm anchors (SRM-5): bed and wake come from the sleep diary, so only three times are asked.
 * - Body checks for lithium / mood stabilisers: thirst, tremor, upset stomach, unsteady, 0..3.
 */
import type { DayRecord } from "./types";

/** Life chart levels, 0..4. The words describe how much the mood got in the way, not how it felt. */
export const LC_MAX = 4;
export const LC_LEVELS: { word: string; down: string; up: string }[] = [
  { word: "None", down: "Not down", up: "Not up" },
  { word: "Mild", down: "Down, but no harder to get things done", up: "Up, more productive than usual" },
  { word: "Low-moderate", down: "Some extra effort to get things done", up: "Some trouble staying on track" },
  { word: "High-moderate", down: "Great effort, some things left undone", up: "Great trouble staying on track" },
  { word: "Severe", down: "Could hardly do anything", up: "Could hardly function" },
];

export const IRRIT_LEVELS = ["None", "A little", "Quite", "Very"] as const;
export const ZERO3 = ["0", "1", "2", "3"] as const; // labels for 0..3 chips
export const ZERO3_WORDS = ["none", "a little", "quite", "a lot"] as const;

/** Activation items, 0..3. `racing` and `spending` take over the matching yes/no early signs (Excel J). */
export const ACTIVATION: [id: string, label: string][] = [
  ["racing", "Racing thoughts"],
  ["talk", "Talking more than usual"],
  ["ideas", "More plans or ideas"],
  ["restless", "Restless or sped up"],
  ["spending", "Spent more than usual"],
  ["risk", "Took risks"],
];

/** Body checks for lithium and other mood stabilisers, 0..3. `thirst` fills Excel L when logged. */
export const LITHIUM_CHECKS: [id: string, label: string][] = [
  ["thirst", "Very thirsty"],
  ["tremor", "Hand tremor"],
  ["stomach", "Upset stomach or diarrhoea"],
  ["unsteady", "Unsteady or clumsy"],
];

/** Social rhythm anchors (bed and wake come from the sleep diary). */
export interface Anchors { contact?: string; start?: string; dinner?: string }
export const ANCHORS: [keyof Anchors, string][] = [
  ["contact", "First contact with someone"],
  ["start", "Started the day's main activity"],
  ["dinner", "Dinner"],
];

/** Early signs that now have their own, finer question, so they aren't asked twice. */
export const SIGNS_COVERED = ["racing", "irritable", "spending"] as const;
export const SIGNS_COVERED_BY_FLUIDS = ["thirsty"] as const;

/** Sets or clears one 0..3 item in a record map; an empty map is removed. */
export function setLevel(map: Record<string, number> | undefined, id: string, v: number | null): Record<string, number> | undefined {
  const next = { ...(map ?? {}) };
  if (v == null) delete next[id];
  else next[id] = v;
  return Object.keys(next).length ? next : undefined;
}

/** How many activation items were above 0 today (for the chart's count row). */
export const activationCount = (r: DayRecord | undefined) => Object.values(r?.act ?? {}).filter((v) => v > 0).length;
