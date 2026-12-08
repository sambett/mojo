/**
 * Daily signals added after the research on what tracks bipolar episodes and anxiety
 * (see the Project doc "Bipolar and anxiety tracking signals"):
 * - energy (−3..+3) and anxiety (0..10), one value per day
 * - "my early signs": an editable yes/no list; the first four fill Excel columns I..L
 * - stress (0 none, 1 some, 2 a lot) and an "exciting win / big new project" flag, kept apart because they point in opposite directions
 * - walk and daylight as minute ranges instead of yes/no (Excel still gets Y/N)
 */
import type { DayRecord } from "./types";
import { toHours } from "./duration";

export type Pole = "up" | "down" | "other";

export interface Sign {
  id: string;
  label: string; // English; translated on screen
  pole: Pole; // which way it usually points: up (mania), down (depression), other
  col?: 8 | 9 | 10 | 11; // Excel Daily column it fills (I..L), built-in signs only
  on: boolean; // shown on Today
  custom?: boolean; // added by you (can be deleted)
}

export const DEFAULT_SIGNS: Sign[] = [
  { id: "energy", label: "Needed little sleep but full of energy", pole: "up", col: 8, on: true },
  { id: "racing", label: "Racing thoughts or impulsive", pole: "up", col: 9, on: true },
  { id: "irritable", label: "Irritable", pole: "other", col: 10, on: true },
  { id: "thirsty", label: "Very thirsty / peeing a lot", pole: "other", col: 11, on: true },
  { id: "withdrew", label: "Withdrew or cancelled plans", pole: "down", on: true },
  { id: "interest", label: "Lost interest in things", pole: "down", on: true },
  { id: "inbed", label: "Stayed in bed much longer", pole: "down", on: true },
  { id: "spending", label: "Spent more than usual", pole: "up", on: false },
];

/** Built-in signs always exist (they map to Excel columns); your own come after them. Hidden ones keep their data. */
export function signsList(saved: Sign[] | undefined): Sign[] {
  const byId = new Map((saved ?? []).map((s) => [s.id, s]));
  const builtIn = DEFAULT_SIGNS.map((d) => ({ ...d, on: byId.get(d.id)?.on ?? d.on }));
  const custom = (saved ?? []).filter((s) => s.custom && !DEFAULT_SIGNS.some((d) => d.id === s.id));
  return [...builtIn, ...custom];
}

export const yn = (v: boolean | undefined) => (v == null ? "" : v ? "Y" : "N");

/** Minute ranges. Index is what's stored (an ordinal, good for analysis); label is shown. */
export const WALK_LEVELS = ["None", "Under 15 min", "15–30 min", "30–60 min", "Over 1 hour"] as const;
export const DAYLIGHT_LEVELS = ["None", "Under 15 min", "15–60 min", "Over 1 hour"] as const;
export const STRESS_LEVELS = ["None", "Some", "A lot"] as const;

export const ENERGY_MIN = -3, ENERGY_MAX = 3;
export const ENERGY_WORDS: Record<number, string> = { [-3]: "Very low", [-2]: "Low", [-1]: "A bit low", 0: "Usual", 1: "A bit high", 2: "High", 3: "Very high" };
export const ANXIETY_MAX = 10;

/** Daylight limits for the typed value. */
export const DAYLIGHT_MAX_MIN = 16 * 60; // no more than 16 hours of daylight in a day

export { parseDuration, showDuration } from "./duration";

/**
 * Excel columns I..L (signs), M (walk), P (stressful event) as Y / N / empty,
 * and O (daylight outdoors) as hours, like sleep and screen time (30 min -> 0.5).
 */
export function excelSignCells(r: DayRecord): { I: string; J: string; K: string; L: string; M: string; O: number | null; P: string } {
  const s = r.signs ?? {};
  const walk = r.walkLvl != null ? yn(r.walkLvl > 0) : (r.walk ?? "");
  return {
    I: yn(s.energy),
    J: r.act ? yn(["racing", "spending", "risk"].some((k) => (r.act![k] ?? 0) > 0)) : yn(s.racing),
    K: r.irrit != null ? yn(r.irrit > 0) : yn(s.irritable),
    L: r.fx?.thirst != null ? yn(r.fx.thirst > 0) : yn(s.thirsty),
    M: walk,
    O: r.dayMin != null ? toHours(r.dayMin) : null,
    P: r.stress != null ? yn(r.stress > 0) : "",
  };
}

/** One minute-precision timestamp per change, so later analysis can see when (and how late) things were logged. */
export const MAX_STAMPS = 40;
export function stamp(r: DayRecord, now: Date = new Date()): void {
  const p = (n: number) => String(n).padStart(2, "0");
  const s = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}`;
  const at = r.at ?? [];
  if (at[at.length - 1] === s) return;
  r.at = [...at, s].slice(-MAX_STAMPS);
}
