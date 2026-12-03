import type { AvatarColor, ThemeChoice } from "../domain/types";
import { STATUS_BAR } from "./palette";

/** "auto" = dark from 21:00 to 06:00, easier on the eyes at night. */
export function isDark(choice: ThemeChoice, now: Date = new Date()): boolean {
  if (choice === "dark") return true;
  if (choice === "light") return false;
  const h = now.getHours();
  return h >= 21 || h < 6;
}

export type PartOfDay = "morning" | "day" | "evening";
export function partOfDay(now: Date = new Date()): PartOfDay {
  const h = now.getHours();
  if (h >= 17 || h < 4) return "evening";
  return h >= 11 ? "day" : "morning";
}

export function applyTheme(dark: boolean, palette: AvatarColor = "sage"): void {
  const root = document.documentElement;
  root.setAttribute("data-theme", dark ? "dark" : "light");
  root.setAttribute("data-palette", palette);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", STATUS_BAR[palette]?.[dark ? 1 : 0] ?? "#F5F1E8");
}
