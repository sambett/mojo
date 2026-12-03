/**
 * Screen translations. Only what you read changes: everything Mojo saves (statuses, Excel row, CSV)
 * stays in English, so the Excel dropdowns and earlier backups keep matching.
 *
 * Usage: t("Good morning"), t("Last backup {n} days ago.", { n: 3 }).
 * The English text is the key; a missing translation falls back to English.
 */
import type { Lang } from "../domain/types";
import { FR } from "./fr";
import { TN } from "./tn";

const DICTS: Record<Lang, Record<string, string>> = { en: {}, fr: FR, tn: TN };
let current: Lang = "en";

export function setLang(l: Lang | undefined) {
  current = l && DICTS[l] ? l : "en";
  if (typeof document !== "undefined") {
    document.documentElement.lang = current === "tn" ? "ar-TN" : current;
    document.documentElement.dir = current === "tn" ? "rtl" : "ltr";
  }
}

export const lang = () => current;

/** Locale for dates and numbers on screen. */
export const locale = () => (current === "fr" ? "fr-FR" : current === "tn" ? "ar-TN" : "en-GB");

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = DICTS[current][key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export const LANGS: [Lang, string][] = [["en", "English"], ["fr", "Français"], ["tn", "تونسي"]];
