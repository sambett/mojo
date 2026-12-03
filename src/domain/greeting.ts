/** What the welcome screen says, and when it shows. Pure functions, no UI. */
import { hm } from "./dates";
import { sleepMinutes, signed } from "./rules";
import type { DayRecord } from "./types";
import { t } from "../i18n";

export type Period = "morning" | "afternoon" | "evening" | "night";

/** 05–12 morning, 12–18 afternoon, 18–22 evening, 22–05 night. */
export function periodOf(now: Date): Period {
  const h = now.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18 && h < 22) return "evening";
  return "night";
}

export function greeting(now: Date, name: string): string {
  const n = name.trim();
  const p = periodOf(now);
  if (p === "night") return n ? t("Hey {name}", { name: n }) : t("Hey there");
  const g = t({ morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening" }[p]);
  return n ? `${g}, ${n}` : g;
}

/**
 * Opening Mojo always shows the welcome. Coming back to it (it was still open in the background)
 * shows it again after a minute away, so switching to WhatsApp and back for a few seconds doesn't.
 */
export function welcomeOnResume(awayMs: number, minAwayMs = 60_000): boolean {
  return awayMs >= minAwayMs;
}

/** One calm, factual line about today. Never a to-do list. */
export function todayLine(r: DayRecord | undefined, sleeping: boolean, now: Date, glassMl: number): string {
  if (sleeping) return t("Sleep mode is on. Tap Woke up on Today when you get up.");
  const parts: string[] = [];
  const sm = sleepMinutes(r);
  if (sm != null) parts.push(t("{h} of sleep", { h: hm(sm) }).replace(/ /g, "\u00a0"));
  if (r?.mood != null) parts.push(`${t("mood")}\u00a0${signed(r.mood)}`);
  if (r?.glasses) parts.push(t("{l} L of water", { l: ((r.glasses * glassMl) / 1000).toFixed(1).replace(/\.0$/, "") }).replace(/ /g, "\u00a0"));
  if (parts.length) return t("So far today: {list}.", { list: parts.join(" · ") });
  if (periodOf(now) === "night") return t("It's late. Mojo is here if you need to log something.");
  if (periodOf(now) === "morning") return t("A new day. Log last night when you're ready.");
  return t("Nothing logged yet today.");
}
