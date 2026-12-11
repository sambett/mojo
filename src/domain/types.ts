import { DEFAULT_SIGNS } from "./signals";
import type { Sign } from "./signals";
import type { OptionalTracker, Profile } from "./profile";
import type { AnxCheck, AnxType, DurationUnit, Exposure, Panic, Prn } from "./anxiety";
import type { Anchors } from "./bipolar";
import type { ReminderPrefs } from "./reminders";
import type { DoseLog, Schedule } from "./schedule";
/** Status values are stored in English on purpose: they match the Excel dropdowns exactly. */
export type DoseStatus = "Taken" | "Late" | "Missed" | "None due";
export type DoseKey = "am" | "pm" | "noon";
export type MealPillKey = "b1" | "a1" | "b2" | "a2";
export type MealPillsStatus = "All taken" | "Some missed" | "All missed" | "None due" | "";
export type Unusual = "Travel" | "Ill" | "Late night out" | "Ramadan" | "Big routine change";
export type ThemeChoice = "auto" | "light" | "dark";
export type DecimalSep = "." | "," | "";
export type AvatarColor = "sage" | "sky" | "lilac" | "clay" | "sand";
export type AvatarStyle = "headphones" | "antenna" | "beanie" | "shades" | "orbit";

/**
 * One mood check-in. Depression ("down") and elevation ("up") are rated separately, 0..5 each,
 * so a mixed state (both up) can be logged. Several check-ins per day are allowed.
 */
export interface MoodCheck {
  t: string; // "HH:MM"
  down: number; // 0..5
  up: number; // 0..5
}

/** One logged day. A night belongs to the day you wake up. All fields are optional. */
export interface DayRecord {
  bed?: string; // "HH:MM"
  wake?: string;
  wakeups?: number;
  quality?: number; // 1..5
  /** −5..+5, the Excel "Mood" column. Worked out from `checks` when there are check-ins; typed directly in older days. */
  mood?: number;
  checks?: MoodCheck[]; // older "mood now" check-ins (0..5); new days use lcDown / lcUp
  lcDown?: number; // life chart "down", 0 none .. 4 severe, rated once in the evening by how much it got in the way
  lcUp?: number; // life chart "up", 0 none .. 4 severe
  irrit?: number; // irritability 0..3
  act?: Record<string, number>; // activation items (racing thoughts, talking more...), 0..3 each; ids in bipolar.ts
  unusualExp?: boolean; // saw/heard things others didn't, or unusual beliefs/suspicion (shown only, never interpreted)
  anchors?: Anchors; // social rhythm: first contact, start of the day's main activity, dinner ("HH:MM")
  fx?: Record<string, number>; // body checks for lithium / mood stabilisers (thirst, tremor...), 0..3 each
  period?: boolean; // period day (opt-in)
  energy?: number; // −3..+3
  anx?: number; // anxiety 0..10: the day's peak (evening rating), or the highest older check-in
  anxAvg?: number; // anxiety 0..10: the day's average (evening rating)
  anxChecks?: AnxCheck[]; // older "anxiety now" check-ins
  antic?: number; // anticipatory anxiety, share of the day: 0 none, 1 under 25%, 2 25–50%, 3 over 50%
  avoidTags?: string[]; // what was avoided: situations and sensations (ids in anxiety.ts)
  safety?: string[]; // safety behaviours used (ids in anxiety.ts)
  body?: Record<string, number>; // physical symptoms 0..3 (ids in anxiety.ts)
  social?: { faced?: number; avoided?: number; rum?: number }; // feared social situations faced / avoided, rumination afterwards 0..3
  impair?: { work?: number; social?: number }; // how much anxiety got in the way, 0..4
  prn?: Prn[]; // as-needed medication doses
  exposures?: Exposure[]; // exposure practice
  panics?: Panic[]; // panic attack log
  avoided?: boolean; // avoided something because of anxiety
  worryMin?: number; // time spent worrying, minutes
  worryUnit?: DurationUnit;
  signs?: Record<string, boolean>; // early signs: true = yes today, false = no
  stress?: number; // 0 none, 1 some, 2 a lot (negative stress or conflict)
  win?: boolean; // exciting win or big new project
  walkLvl?: number; // index in WALK_LEVELS
  dayLvl?: number; // older daylight range (index in DAYLIGHT_LEVELS), kept for days logged before dayMin
  dayMin?: number; // daylight outdoors in minutes (typed as minutes or hours)
  dayUnit?: "min" | "h"; // how you typed it, so it shows back the same way
  dayAM?: boolean; // some of the daylight was before noon
  at?: string[]; // when entries were made, "YYYY-MM-DDTHH:MM" (silent; for analysis)
  am?: string;
  amStatus?: DoseStatus;
  pm?: string;
  pmStatus?: DoseStatus;
  noonOn?: boolean;
  noon?: string;
  noonStatus?: DoseStatus;
  mp?: Partial<Record<MealPillKey, boolean>>;
  doses?: Record<string, DoseLog>; // doses you added yourself (built-in ones use the fields above)
  dueOn?: Record<string, boolean>; // "some days" doses switched on for this day
  meals?: Record<string, string>; // meals you added yourself, "HH:MM"
  glasses?: number;
  pees?: number;
  nightPees?: number;
  coffee?: number; // 0..6 (6 = 6+)
  naps?: number[]; // length of each nap in minutes, in the order logged
  meal1?: string;
  meal2?: string;
  walk?: "Y" | "N";
  screen?: number; // 1..10 (10 = 10+)
  unusual?: Unusual;
  note?: string;
  recalled?: boolean;
  sent?: boolean;
  updated?: number;
}

export interface Settings {
  amTime: string;
  pmTime: string;
  noonTime: string;
  lateMin: number;
  glassMl: number;
  mealPills: Record<MealPillKey, boolean>;
  theme: ThemeChoice;
  decimal: DecimalSep;
  setupDone: boolean;
  name: string; // what Mojo calls you on the welcome screen
  avatar: AvatarColor;
  avatarStyle: AvatarStyle;
  welcome: boolean; // show the welcome screen when opening Mojo
  nextAppt: string; // next psychiatrist appointment "YYYY-MM-DD", or ""
  backupEvery: number; // days between backup reminders
  gapDays: number; // how many days back the "you haven't logged" check looks (0 = off)
  gapDismissed: string; // "YYYY-MM-DD" the gap check was dismissed on
  lang: Lang; // screens only: data is always saved in English
  autoColor: AutoColor; // Mo (and the whole app) changes colour by itself
  haptics: boolean; // short vibration on taps
  signs: Sign[]; // "my early signs" list
  profiles: Profile[]; // what you keep an eye on: bipolar, anxiety, or both
  trackers: Partial<Record<OptionalTracker, boolean>>; // your own on/off choices, over the profile defaults
  anxTypes?: AnxType[]; // which kinds of anxiety the anxiety profile covers (worry, panic, social); absent = worry + panic
  reminders?: ReminderPrefs; // which calendar reminders Mojo writes (Settings › Reminders)
  quickToday?: boolean; // Today shows only the basics ("just tonight")
  schedule?: Schedule; // meals and doses; absent in older data (worked out from amTime, pmTime, noonTime, mealPills)
}

export type AutoColor = "off" | "daily" | "weekly";

export type Lang = "en" | "fr" | "tn";

/** When a medication is taken, as on the prescription. */
export type RxTime = "Morning" | "Noon" | "Evening" | "Night" | "Before meals" | "After meals";
export const RX_TIMES: RxTime[] = ["Morning", "Noon", "Evening", "Night", "Before meals", "After meals"];
export type Helped = "Yes" | "A bit" | "No" | "Too early";

/** One medication line on a prescription. Dose is per intake; the daily total is dose × number of clock times. */
export interface RxItem {
  med: string;
  dose: number; // mg per intake
  times: RxTime[];
}

/** One paper prescription, as written. The medication timeline is worked out from these. */
export interface Prescription {
  id: string;
  date: string; // "YYYY-MM-DD"
  doctor?: string;
  items: RxItem[];
  stopAll?: boolean; // "stopped all medication" from this date (a gap)
  note?: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  kg: number;
  note?: string;
}

/** What you note about one medication as a whole: side effects and why it was stopped. Key: medication name in lower case. */
export interface MedNote {
  sideEffects?: string;
  whyStopped?: string;
}

export type ScaleId = "ASRM" | "PHQ-9" | "GAD-7";

/** One filled-in questionnaire. */
export interface ScaleResult {
  id: string;
  date: string; // "YYYY-MM-DD"
  scale: ScaleId;
  answers: number[];
  total: number;
}

/** One blood test or measurement, values exactly as typed from the lab sheet. No reference ranges, no colours. */
export interface LabEntry {
  id: string;
  date: string; // "YYYY-MM-DD"
  test: string; // e.g. "Lithium level", "TSH"
  value: string; // as typed, with its unit, e.g. "0.7 mmol/L"
  hoursPostDose?: number; // hours after the last dose (matters for lithium)
  next?: string; // next test date set by the doctor, "YYYY-MM-DD"
  note?: string;
}

export interface MojoData {
  settings: Settings;
  days: Record<string, DayRecord>; // key: "YYYY-MM-DD"
  sleepingRow: string | null; // set while you are in bed; night taps go to this row
  lastBackup: string; // "YYYY-MM-DD" or ""
  prescriptions: Prescription[];
  helped: Record<string, Helped>; // key: medication name in lower case
  medNotes: Record<string, MedNote>; // key: medication name in lower case
  weights: WeightEntry[];
  scales: ScaleResult[];
  labs: LabEntry[];
}

export const DEFAULT_SETTINGS: Settings = {
  amTime: "08:00",
  pmTime: "21:30",
  noonTime: "13:00",
  lateMin: 60,
  glassMl: 250,
  mealPills: { b1: false, a1: false, b2: false, a2: false },
  theme: "auto",
  decimal: "",
  setupDone: false,
  name: "",
  avatar: "sage",
  avatarStyle: "headphones",
  welcome: true,
  nextAppt: "",
  backupEvery: 7,
  gapDays: 7,
  gapDismissed: "",
  lang: "en",
  autoColor: "off",
  haptics: true,
  signs: DEFAULT_SIGNS,
  profiles: ["bipolar"],
  trackers: {},
};

export const MEAL_PILLS: [MealPillKey, string][] = [
  ["b1", "Before 1st meal"],
  ["a1", "After 1st meal"],
  ["b2", "Before 2nd meal"],
  ["a2", "After 2nd meal"],
];

export const UNUSUAL_OPTIONS: Unusual[] = ["Travel", "Ill", "Late night out", "Ramadan", "Big routine change"];

export function emptyData(): MojoData {
  return { settings: structuredClone(DEFAULT_SETTINGS), days: {}, sleepingRow: null, lastBackup: "", prescriptions: [], helped: {}, medNotes: {}, weights: [], scales: [], labs: [] };
}
