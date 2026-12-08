/**
 * Validated self-report questionnaires, filled in weekly or before an appointment (not daily):
 * - ASRM (Altman Self-Rating Mania Scale, Altman et al. 1997): 5 items, 0..4, past week. 6 or more suggests (hypo)mania.
 * - PHQ-9 (Kroenke et al. 2001, public domain): 9 items, 0..3, past 2 weeks. Depression severity 5/10/15/20.
 * - GAD-7 (Spitzer et al. 2006, public domain): 7 items, 0..3, past 2 weeks. Anxiety severity 5/10/15.
 * These are screening aids to discuss with the psychiatrist, not a diagnosis.
 * Check ASRM wording against the copy your psychiatrist uses.
 */
import { addDays, diffDays } from "./dates";
import { scalesFor } from "./profile";
import type { ScaleId, ScaleResult, Settings } from "./types";

export interface Question { text: string; options: string[] }
export interface ScaleDef {
  id: ScaleId;
  name: string;
  about: string;
  period: string;
  everyDays: number;
  questions: Question[];
  max: number;
  bands: [number, string][]; // [min score, label], ascending
  flagAt: number; // score worth raising with the psychiatrist
}

const FREQ = ["Not at all", "Several days", "More than half the days", "Nearly every day"];

const asrm = (what: string, last: string): Question => ({
  text: what,
  options: [
    `I do not feel ${what.toLowerCase()} than usual.`,
    `I occasionally feel ${what.toLowerCase()} than usual.`,
    `I often feel ${what.toLowerCase()} than usual.`,
    `I feel ${what.toLowerCase()} than usual most of the time.`,
    last,
  ],
});

export const SCALES: Record<ScaleId, ScaleDef> = {
  "ASRM": {
    id: "ASRM", name: "ASRM · mania", about: "Altman Self-Rating Mania Scale: 5 questions about feeling up.", period: "the past week", everyDays: 7,
    questions: [
      asrm("Happier or more cheerful", "I feel happier or more cheerful than usual all of the time."),
      asrm("More self-confident", "I feel extremely self-confident all of the time."),
      { text: "Sleep", options: [
        "I do not need less sleep than usual.", "I occasionally need less sleep than usual.", "I often need less sleep than usual.",
        "I frequently need less sleep than usual.", "I can go all day and all night without any sleep and still not feel tired."] },
      { text: "Talking", options: [
        "I do not talk more than usual.", "I occasionally talk more than usual.", "I often talk more than usual.",
        "I frequently talk more than usual.", "I talk constantly and cannot be interrupted."] },
      { text: "Activity", options: [
        "I have not been more active (socially, sexually, at work, home or school) than usual.", "I have occasionally been more active than usual.",
        "I have often been more active than usual.", "I have frequently been more active than usual.", "I am constantly active or on the go all the time."] },
    ],
    max: 20, bands: [[0, "No sign of mania"], [6, "Possible hypomania or mania"]], flagAt: 6,
  },
  "PHQ-9": {
    id: "PHQ-9", name: "PHQ-9 · depression", about: "9 questions about feeling down.", period: "the past 2 weeks", everyDays: 14,
    questions: [
      "Little interest or pleasure in doing things",
      "Feeling down, depressed, or hopeless",
      "Trouble falling or staying asleep, or sleeping too much",
      "Feeling tired or having little energy",
      "Poor appetite or overeating",
      "Feeling bad about yourself, or that you are a failure or have let yourself or your family down",
      "Trouble concentrating on things, such as reading or watching television",
      "Moving or speaking so slowly that other people could have noticed, or the opposite: being so fidgety or restless that you have been moving around a lot more than usual",
      "Thoughts that you would be better off dead, or of hurting yourself in some way",
    ].map((text) => ({ text, options: FREQ })),
    max: 27, bands: [[0, "Minimal"], [5, "Mild"], [10, "Moderate"], [15, "Moderately severe"], [20, "Severe"]], flagAt: 10,
  },
  "GAD-7": {
    id: "GAD-7", name: "GAD-7 · anxiety", about: "7 questions about worry and nerves.", period: "the past 2 weeks", everyDays: 14,
    questions: [
      "Feeling nervous, anxious, or on edge",
      "Not being able to stop or control worrying",
      "Worrying too much about different things",
      "Trouble relaxing",
      "Being so restless that it's hard to sit still",
      "Becoming easily annoyed or irritable",
      "Feeling afraid as if something awful might happen",
    ].map((text) => ({ text, options: FREQ })),
    max: 21, bands: [[0, "Minimal"], [5, "Mild"], [10, "Moderate"], [15, "Severe"]], flagAt: 10,
  },
};

export const SCALE_IDS: ScaleId[] = ["ASRM", "PHQ-9", "GAD-7"];

export const total = (answers: number[]) => answers.reduce((a, b) => a + (b ?? 0), 0);

export function band(id: ScaleId, score: number): string {
  const b = SCALES[id].bands.filter(([min]) => score >= min);
  return b[b.length - 1][1];
}

/** PHQ-9 question 9 (thoughts of death or self-harm) answered above 0 always deserves attention. */
export const urgentAnswer = (r: Pick<ScaleResult, "scale" | "answers">) => r.scale === "PHQ-9" && (r.answers[8] ?? 0) > 0;

export function latest(results: ScaleResult[], id: ScaleId): ScaleResult | null {
  return results.filter((r) => r.scale === id).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).pop() ?? null;
}

/**
 * Which questionnaires are due today: never done, done `everyDays` or more ago,
 * or an appointment is within 3 days and the last one is older than 5 days.
 */
export function dueScales(results: ScaleResult[], s: Pick<Settings, "nextAppt"> & Partial<Pick<Settings, "profiles" | "trackers">>, today: string): { ids: ScaleId[]; forAppt: boolean } {
  const apptSoon = !!s.nextAppt && s.nextAppt >= today && diffDays(today, s.nextAppt) <= 3;
  const ids = scalesFor(s).filter((id) => {
    const l = latest(results, id);
    if (!l) return true;
    const age = diffDays(l.date, today);
    return age >= SCALES[id].everyDays || (apptSoon && age > 5);
  });
  return { ids, forAppt: apptSoon && ids.length > 0 };
}

export const nextDue = (results: ScaleResult[], id: ScaleId) => {
  const l = latest(results, id);
  return l ? addDays(l.date, SCALES[id].everyDays) : null;
};
