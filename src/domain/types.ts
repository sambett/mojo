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

/** One logged day. A night belongs to the day you wake up. All fields are optional. */
export interface DayRecord {
  bed?: string; // "HH:MM"
  wake?: string;
  wakeups?: number;
  quality?: number; // 1..5
  mood?: number; // -5..+5
  am?: string;
  amStatus?: DoseStatus;
  pm?: string;
  pmStatus?: DoseStatus;
  noonOn?: boolean;
  noon?: string;
  noonStatus?: DoseStatus;
  mp?: Partial<Record<MealPillKey, boolean>>;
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
}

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

export interface MojoData {
  settings: Settings;
  days: Record<string, DayRecord>; // key: "YYYY-MM-DD"
  sleepingRow: string | null; // set while you are in bed; night taps go to this row
  lastBackup: string; // "YYYY-MM-DD" or ""
  prescriptions: Prescription[];
  helped: Record<string, Helped>; // key: medication name in lower case
  weights: WeightEntry[];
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
};

export const MEAL_PILLS: [MealPillKey, string][] = [
  ["b1", "Before 1st meal"],
  ["a1", "After 1st meal"],
  ["b2", "Before 2nd meal"],
  ["a2", "After 2nd meal"],
];

export const UNUSUAL_OPTIONS: Unusual[] = ["Travel", "Ill", "Late night out", "Ramadan", "Big routine change"];

export function emptyData(): MojoData {
  return { settings: structuredClone(DEFAULT_SETTINGS), days: {}, sleepingRow: null, lastBackup: "", prescriptions: [], helped: {}, weights: [] };
}
