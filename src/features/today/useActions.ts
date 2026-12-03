/** Everything you can tap on the Today screen, in one place. */
import { nowHM, today } from "../../domain/dates";
import { nightRowFor } from "../../domain/rules";
import { doseLog, mealTime, scheduleOf, setDoseLog, setMealTime, statusFor, usualOf } from "../../domain/schedule";
import type { DayRecord, DoseStatus } from "../../domain/types";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

type CounterField = "glasses" | "pees" | "coffee" | "wakeups";
const LIMITS: Record<CounterField, [number, number, string, string]> = {
  glasses: [0, 40, "Water +1", "Water −1"],
  pees: [0, 60, "Pee logged", "Pee removed"],
  coffee: [0, 6, "Coffee +1", "Coffee −1"],
  wakeups: [0, 9, "Night wake-up +1", "Night wake-up −1"],
};
export const napLabel = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) : ""}` : `${m} min`);

export function useActions() {
  const m = useMojo();
  const { data, date, mutateDay, openSheet, whenLabel } = m;
  const s = data.settings;

  /** +1/−1 on a counter. Pees and night wake-ups go to the sleeping row while you are in bed. */
  function bump(field: CounterField, delta: 1 | -1) {
    const night = (field === "pees" || field === "wakeups") && !!data.sleepingRow;
    const d = night ? data.sleepingRow! : date;
    const cur = data.days[d]?.[field] ?? 0;
    const [lo, hi, up, down] = LIMITS[field];
    const v = Math.max(lo, Math.min(hi, cur + delta));
    if (v === cur) return;
    mutateDay(d, (r) => {
      r[field] = v;
      if (field === "pees") {
        if (delta > 0 && night) r.nightPees = (r.nightPees ?? 0) + 1;
        if (delta < 0) r.nightPees = Math.min(r.nightPees ?? 0, v);
      }
    }, `${t(delta > 0 ? up : down)} · ${whenLabel(d)}${night && delta > 0 && field === "pees" ? " · " + t("night") : ""}`);
  }

  const sc = scheduleOf(s);
  const slotOf = (id: string) => sc.doses.find((d) => d.id === id);
  const doseName = (id: string) => t(slotOf(id)?.name ?? "Dose");
  const mealName = (id: string) => t(sc.meals.find((x) => x.id === id)?.name ?? "Meal");

  /** Logs a dose by id. Without a status it is "Taken" or "Late" against the dose's usual time. */
  function setDose(d: string, id: string, tm: string | null, status?: DoseStatus) {
    const slot = slotOf(id);
    const st = status ?? statusFor(slot ? usualOf(slot, sc) : undefined, tm!, s.lateMin);
    mutateDay(d, (r) => setDoseLog(r, id, { t: tm ?? undefined, st }), `${doseName(id)} ${t(st).toLowerCase()}${tm ? " · " + tm : ""}`);
  }

  function editDoseTime(id: string) {
    const cur = doseLog(data.days[date], id).t;
    const slot = slotOf(id);
    openSheet({
      type: "time", title: "Dose taken at",
      value: cur ?? (slot ? usualOf(slot, sc) : undefined) ?? nowHM(),
      onSave: (tm) => setDose(date, id, tm),
      onClear: cur ? () => mutateDay(date, (x) => setDoseLog(x, id, null)) : undefined,
    });
  }

  function editTime(field: "bed" | "wake", title: string) {
    const current = data.days[date]?.[field];
    openSheet({
      type: "time", title,
      value: current ?? nowHM(),
      onSave: (tm) => mutateDay(date, (x) => { x[field] = tm; }),
      onClear: current ? () => mutateDay(date, (x) => { delete x[field]; }) : undefined,
    });
  }

  /** "Went to bed" now: at 18:00 or later it goes to tomorrow's row, and Mojo enters sleeping mode. */
  function bedNow() {
    const tm = nowHM();
    const row = date === today() ? nightRowFor(tm, today()) : date;
    if (date === today()) m.setSleepingRow(row);
    mutateDay(row, (r) => { r.bed = tm; }, t("Good night · bedtime {time}", { time: tm }));
  }

  function wakeNow() {
    const row = data.sleepingRow ?? date;
    const tm = nowHM();
    m.setSleepingRow(null);
    m.setDate(row > today() ? today() : row);
    mutateDay(row, (r) => { r.wake = tm; }, t("Good morning · woke up {time}", { time: tm }));
  }

  function takeDose(id: string) {
    if (date < today()) return editDoseTime(id);
    setDose(date, id, nowHM());
  }

  function doseMenu(id: string) {
    openSheet({
      type: "list", title: "This dose", value: undefined,
      options: [
        { value: "time", label: "Change the time" },
        { value: "Missed", label: "Mark as missed" },
        { value: "None due", label: "Mark as none due" },
        { value: "clear", label: "Clear this dose" },
      ],
      onPick: (v) => {
        if (v === "time") return editDoseTime(id);
        if (v === "clear") return mutateDay(date, (r) => setDoseLog(r, id, null));
        setDose(date, id, null, v as DoseStatus);
      },
    });
  }

  function skipDose(id: string) {
    openSheet({
      type: "list", title: "Skip this dose", value: undefined,
      options: [
        { value: "Missed", label: "Missed", hint: "I forgot or could not take it" },
        { value: "None due", label: "None due", hint: "No dose was planned" },
      ],
      onPick: (v) => setDose(date, id, null, v as DoseStatus),
    });
  }

  function editMealTime(id: string) {
    const cur = mealTime(data.days[date], id);
    openSheet({
      type: "time", title: t("{meal} at", { meal: mealName(id) }),
      value: cur ?? sc.meals.find((x) => x.id === id)?.time ?? nowHM(),
      onSave: (tm) => mutateDay(date, (x) => setMealTime(x, id, tm)),
      onClear: cur ? () => mutateDay(date, (x) => setMealTime(x, id, null)) : undefined,
    });
  }

  function mealNow(id: string) {
    if (date < today()) return editMealTime(id);
    const tm = nowHM();
    mutateDay(date, (r) => setMealTime(r, id, tm), `${mealName(id)} · ${tm}`);
  }

  /** Nap: pick how long it was; each nap is kept so "−" removes the last one. */
  function addNap() {
    openSheet({
      type: "list", title: "How long was the nap?", value: undefined,
      options: [[15, "Short (about 15 min)"], [30, "30 minutes"], [45, "45 minutes"], [60, "1 hour"], [90, "1 h 30"], [120, "2 hours or more"]].map(([v, l]) => ({ value: v, label: String(l) })),
      onPick: (v) => mutateDay(date, (r) => { r.naps = [...(r.naps ?? []), Number(v)]; }, `${t("Nap logged")} · ${napLabel(Number(v))} · ${whenLabel(date)}`),
    });
  }
  function removeNap() {
    const naps = data.days[date]?.naps ?? [];
    if (!naps.length) return;
    mutateDay(date, (r) => { r.naps = (r.naps ?? []).slice(0, -1); if (!r.naps.length) delete r.naps; }, t("Nap removed"));
  }

  const set = (fn: (r: DayRecord) => void) => mutateDay(date, fn);

  return { bump, setDose, editTime, editDoseTime, bedNow, wakeNow, takeDose, doseMenu, skipDose, mealNow, editMealTime, addNap, removeNap, set };
}
