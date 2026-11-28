import type { ThemeChoice } from "../domain/types";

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

export function applyTheme(dark: boolean): void {
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#1C1A17" : "#F5F1E8");
}
