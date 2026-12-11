/**
 * The appointment view: plain numbers for the last few weeks, as logged, to talk through with a psychiatrist.
 * Counts and averages only. Nothing is scored, flagged or interpreted. Pure functions.
 */
import { isMixedLC, dayLC } from "./mood";
import { doseLog, isDue, scheduleOf } from "./schedule";
import { sleepMinutes } from "./rules";
import { mean } from "./stats";
import type { MojoData } from "./types";

export interface VisitFacts {
  days: number; // days in the window
  logged: number; // days with anything logged
  sleepAvg: number | null; // hours a night
  nightsLogged: number;
  doses: { taken: number; late: number; missed: number }; // doses that were due and had a status
  mood: { rated: number; up: number; down: number; mixed: number; steady: number };
  panics: number;
  anxAvg: number | null;
}

export function visitFacts(data: MojoData, dates: string[]): VisitFacts {
  const rs = dates.map((d) => data.days[d]);
  const sleeps = rs.map(sleepMinutes).filter((m): m is number => m != null).map((m) => m / 60);
  const doses = { taken: 0, late: 0, missed: 0 };
  const sc = scheduleOf(data.settings);
  for (const r of rs) if (r) for (const slot of sc.doses) {
    const st = doseLog(r, slot.id).st;
    if (st && st !== "None due" && isDue(r, slot)) doses[st === "Taken" ? "taken" : st === "Late" ? "late" : "missed"]++;
  }
  const lc = rs.map(dayLC).filter((x): x is NonNullable<typeof x> => x != null);
  const anx = rs.map((r) => r?.anxAvg ?? r?.anx).filter((v): v is number => v != null);
  return {
    days: dates.length, logged: rs.filter(Boolean).length,
    sleepAvg: mean(sleeps), nightsLogged: sleeps.length, doses,
    mood: {
      rated: lc.length, mixed: lc.filter(isMixedLC).length,
      up: lc.filter((x) => x.up > 0 && !x.down).length, down: lc.filter((x) => x.down > 0 && !x.up).length,
      steady: lc.filter((x) => !x.up && !x.down).length,
    },
    panics: rs.reduce((n, r) => n + (r?.panics?.length ?? 0), 0),
    anxAvg: mean(anx),
  };
}

/** Days with anything logged in the month of `end`, up to `end`. */
export function loggedThisMonth(days: MojoData["days"], end: string): { n: number; of: number } {
  const [y, m, d] = end.split("-").map(Number);
  let n = 0;
  for (let i = 1; i <= d; i++) if (days[`${y}-${String(m).padStart(2, "0")}-${String(i).padStart(2, "0")}`]) n++;
  return { n, of: d };
}
