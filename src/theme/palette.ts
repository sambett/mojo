/**
 * The app's colours follow Mo's colour (Settings › Mo's colour), or rotate by themselves
 * every day or every week. Mood colours (down, up, mixed) never change: they carry meaning.
 */
import { diffDays, today } from "../domain/dates";
import type { AvatarColor, Settings } from "../domain/types";

export const PALETTES: AvatarColor[] = ["sage", "sky", "lilac", "clay", "sand"];

/** Background colour for the phone's status bar, light and dark, per palette. */
export const STATUS_BAR: Record<AvatarColor, [string, string]> = {
  sage: ["#EBF1E8", "#171C18"], sky: ["#EEF2F5", "#171B20"], lilac: ["#F3F0F6", "#1C1A21"],
  clay: ["#F7EFE9", "#1E1A18"], sand: ["#F8EFD9", "#1E1B13"],
};

const EPOCH = "2026-01-05"; // a Monday, so weekly changes happen on Mondays

/** Mo's colour right now: the one you picked, or today's / this week's in the rotation (starting from yours). */
export function moColor(s: Pick<Settings, "avatar" | "autoColor">, day: string = today()): AvatarColor {
  if (!s.autoColor || s.autoColor === "off") return s.avatar;
  const n = Math.floor(diffDays(EPOCH, day) / (s.autoColor === "weekly" ? 7 : 1));
  const start = Math.max(0, PALETTES.indexOf(s.avatar));
  return PALETTES[(((start + n) % PALETTES.length) + PALETTES.length) % PALETTES.length];
}
