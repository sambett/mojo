/**
 * Profiles and trackers: the single source of truth for what Mojo shows.
 *
 * A profile (bipolar, anxiety, or both) switches on a set of trackers. Each optional tracker can then be
 * switched on or off by hand in Settings. Screens never check profiles directly: they ask `isOn(settings, id)`.
 * Switching a tracker off only hides it; its data stays in storage and in backups.
 */
import type { ScaleId, Settings } from "./types";
import { anxTypesOf } from "./anxiety";
import type { AnxType } from "./anxiety";

export type Profile = "bipolar" | "anxiety";
export const PROFILES: Profile[] = ["bipolar", "anxiety"];

/** Core modules come from the profile; optional ones can be overridden in Settings › What to track. */
export type CoreTracker = "mood" | "anxiety";
export type OptionalTracker = "fluids" | "coffee" | "naps" | "walk" | "daylight" | "screen" | "meals" | "weight" | "rhythm" | "labs" | "prn" | "period";
export type TrackerId = CoreTracker | OptionalTracker;

export interface TrackerInfo {
  id: TrackerId;
  label: string; // English; translated on screen
  hint: string;
  profiles: Profile[]; // switched on by default for these profiles
  optional: boolean; // can be switched on/off by hand
}

export const TRACKERS: TrackerInfo[] = [
  { id: "mood", label: "Mood (down / up)", hint: "Life chart, irritability, activation, early signs", profiles: ["bipolar"], optional: false },
  { id: "anxiety", label: "Anxiety and panic", hint: "Panic attacks, avoidance, exposure, worry", profiles: ["anxiety"], optional: false },
  { id: "fluids", label: "Water, peeing and lithium checks", hint: "Thirst, tremor, stomach: useful with lithium and other mood stabilisers", profiles: ["bipolar"], optional: true },
  { id: "rhythm", label: "Daily rhythm", hint: "First contact, start of the day, dinner", profiles: ["bipolar"], optional: true },
  { id: "labs", label: "Blood tests", hint: "Lithium or valproate levels, kidney, thyroid", profiles: ["bipolar"], optional: true },
  { id: "prn", label: "As-needed medication", hint: "Each extra dose, why, and how much it helped", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "period", label: "Period days", hint: "Mood and panic can change with the cycle", profiles: [], optional: true },
  { id: "coffee", label: "Coffee", hint: "High doses can trigger panic or affect sleep", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "naps", label: "Naps", hint: "", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "walk", label: "Walk or exercise", hint: "", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "daylight", label: "Daylight outdoors", hint: "", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "screen", label: "Screen time", hint: "", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "meals", label: "Meals", hint: "", profiles: ["bipolar", "anxiety"], optional: true },
  { id: "weight", label: "Weight", hint: "Medication side effects often show here", profiles: ["bipolar", "anxiety"], optional: true },
];

type ProfileSettings = Pick<Settings, "profiles" | "trackers" | "anxTypes">;

/** Anxiety module on and this kind of anxiety picked (Settings › What Mojo is for). */
export const anxOn = (s: Partial<ProfileSettings>, k: AnxType) => isOn(s, "anxiety") && anxTypesOf(s).includes(k);

/** Profiles in use; an empty list (older data) counts as bipolar, which is what Mojo was built for. */
export const profilesOf = (s: Partial<ProfileSettings>): Profile[] => (s.profiles?.length ? s.profiles : ["bipolar"]);
export const hasProfile = (s: Partial<ProfileSettings>, p: Profile) => profilesOf(s).includes(p);

export function isOn(s: Partial<ProfileSettings>, id: TrackerId): boolean {
  const info = TRACKERS.find((x) => x.id === id)!;
  const byProfile = info.profiles.some((p) => profilesOf(s).includes(p));
  if (!info.optional) return byProfile;
  return s.trackers?.[id as OptionalTracker] ?? byProfile;
}

/** Weekly questionnaires per profile. Bipolar keeps GAD-7 too (anxiety is common alongside bipolar). */
export function scalesFor(s: Partial<ProfileSettings>): ScaleId[] {
  const out = new Set<ScaleId>();
  if (hasProfile(s, "bipolar")) ["ASRM", "PHQ-9", "GAD-7"].forEach((x) => out.add(x as ScaleId));
  if (hasProfile(s, "anxiety")) ["GAD-7", "PHQ-9"].forEach((x) => out.add(x as ScaleId));
  return (["ASRM", "PHQ-9", "GAD-7"] as ScaleId[]).filter((x) => out.has(x));
}
