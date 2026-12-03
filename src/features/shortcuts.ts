/**
 * Home-screen shortcuts (long-press the Mojo icon): "Mood now", "Water +", "Took my dose".
 * The manifest opens index.html?do=mood|water|dose; this reads it once and runs it after the lock.
 */
import { useEffect, useRef } from "react";
import { nowHM, today } from "../domain/dates";
import { isOn } from "../domain/profile";
import { pickDoseSlot, scheduleOf, setDoseLog, statusFor, usualOf } from "../domain/schedule";
import { useMojo } from "../state/store";
import { t } from "../i18n";

export type ShortcutAction = "mood" | "water" | "dose";

/** Read at start-up, then removed from the address so a reload doesn't repeat it. */
export const START_ACTION: ShortcutAction | null = (() => {
  try {
    const a = new URLSearchParams(window.location.search).get("do");
    if (a) window.history.replaceState(null, "", window.location.pathname + (window.location.hash || "#today"));
    return a === "mood" || a === "water" || a === "dose" ? a : null;
  } catch { return null; }
})();

export function useShortcut(ready: boolean) {
  const { data, mutateDay, setDate, openSheet } = useMojo();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current || !START_ACTION) return;
    done.current = true;
    const d = today();
    setDate(d);
    if (window.location.hash !== "#today") window.location.hash = "today";
    if (START_ACTION === "water") {
      mutateDay(d, (r) => { r.glasses = Math.min(40, (r.glasses ?? 0) + 1); }, `${t("Water +1")} · ${nowHM()}`);
    } else if (START_ACTION === "dose") {
      const sc = scheduleOf(data.settings);
      const slot = pickDoseSlot(data.days[d], sc, nowHM());
      if (!slot) { openSheet({ type: "msg", title: t("All doses logged"), text: t("Every dose for today is already marked. Change one on Today if needed.") }); return; }
      const now = nowHM();
      const st = statusFor(usualOf(slot, sc), now, data.settings.lateMin);
      mutateDay(d, (r) => setDoseLog(r, slot.id, { t: now, st }), `${t(slot.name)} ${t(st).toLowerCase()} · ${now}`);
    } else {
      window.setTimeout(() => document.getElementById(isOn(data.settings, "mood") ? "mood-card" : "anxiety-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    }
  }, [ready, data, mutateDay, setDate, openSheet]);
}
