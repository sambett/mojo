/** Everything you can tap on the Today screen, in one place. */
import { nowHM, today } from "../../domain/dates";
import { doseStatus, nightRowFor, usualTime } from "../../domain/rules";
import type { DayRecord, DoseKey, DoseStatus } from "../../domain/types";
import { useMojo } from "../../state/store";

type CounterField = "glasses" | "pees" | "coffee" | "wakeups";
const LIMITS: Record<CounterField, [number, number, string, string]> = {
  glasses: [0, 40, "Water +1", "Water −1"],
  pees: [0, 60, "Pee logged", "Pee removed"],
  coffee: [0, 6, "Coffee +1", "Coffee −1"],
  wakeups: [0, 9, "Night wake-up +1", "Night wake-up −1"],
};
const DOSE_NAME: Record<DoseKey, string> = { am: "Morning", pm: "Evening", noon: "Noon" };
export const napLabel = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) : ""}` : `${m} min`);
const statusKey = (k: DoseKey) => `${k}Status` as "amStatus" | "pmStatus" | "noonStatus";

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
    }, `${delta > 0 ? up : down} · ${whenLabel(d)}${night && delta > 0 && field === "pees" ? " · night" : ""}`);
  }

  function setDose(d: string, key: DoseKey, t: string | null, status?: DoseStatus) {
    const st = status ?? doseStatus(usualTime(s, key), t!, s.lateMin);
    mutateDay(d, (r) => {
      if (t) r[key] = t; else delete r[key];
      r[statusKey(key)] = st;
    }, `${DOSE_NAME[key]} dose ${st.toLowerCase()}${t ? " · " + t : ""}`);
  }

  function editTime(field: "bed" | "wake" | "meal1" | "meal2" | DoseKey, title: string) {
    const r = data.days[date] ?? {};
    const isDose = field === "am" || field === "pm" || field === "noon";
    const current = r[field];
    openSheet({
      type: "time", title,
      value: current ?? (isDose ? usualTime(s, field as DoseKey) : nowHM()),
      onSave: (t) => (isDose ? setDose(date, field as DoseKey, t) : mutateDay(date, (x) => { x[field] = t; })),
      onClear: current ? () => mutateDay(date, (x) => {
        delete x[field];
        if (isDose) delete x[statusKey(field as DoseKey)];
      }) : undefined,
    });
  }

  /** "Went to bed" now: at 18:00 or later it goes to tomorrow's row, and Mojo enters sleeping mode. */
  function bedNow() {
    const t = nowHM();
    const row = date === today() ? nightRowFor(t, today()) : date;
    if (date === today()) m.setSleepingRow(row);
    mutateDay(row, (r) => { r.bed = t; }, `Good night · bedtime ${t}`);
  }

  function wakeNow() {
    const row = data.sleepingRow ?? date;
    const t = nowHM();
    m.setSleepingRow(null);
    m.setDate(row > today() ? today() : row);
    mutateDay(row, (r) => { r.wake = t; }, `Good morning · woke up ${t}`);
  }

  function takeDose(key: DoseKey) {
    if (date < today()) return editTime(key, "Dose taken at");
    setDose(date, key, nowHM());
  }

  function doseMenu(key: DoseKey) {
    openSheet({
      type: "list", title: "This dose", value: undefined,
      options: [
        { value: "time", label: "Change the time" },
        { value: "Missed", label: "Mark as missed" },
        { value: "None due", label: "Mark as none due" },
        { value: "clear", label: "Clear this dose" },
      ],
      onPick: (v) => {
        if (v === "time") return editTime(key, "Dose taken at");
        if (v === "clear") return mutateDay(date, (r) => { delete r[key]; delete r[statusKey(key)]; });
        setDose(date, key, null, v as DoseStatus);
      },
    });
  }

  function skipDose(key: DoseKey) {
    openSheet({
      type: "list", title: "Skip this dose", value: undefined,
      options: [
        { value: "Missed", label: "Missed", hint: "I forgot or could not take it" },
        { value: "None due", label: "None due", hint: "No dose was planned" },
      ],
      onPick: (v) => setDose(date, key, null, v as DoseStatus),
    });
  }

  function mealNow(k: "meal1" | "meal2") {
    if (date < today()) return editTime(k, k === "meal1" ? "First meal at" : "Second meal at");
    const t = nowHM();
    mutateDay(date, (r) => { r[k] = t; }, `${k === "meal1" ? "First" : "Second"} meal · ${t}`);
  }

  /** Nap: pick how long it was; each nap is kept so "−" removes the last one. */
  function addNap() {
    openSheet({
      type: "list", title: "How long was the nap?", value: undefined,
      options: [[15, "Short (about 15 min)"], [30, "30 minutes"], [45, "45 minutes"], [60, "1 hour"], [90, "1 h 30"], [120, "2 hours or more"]].map(([v, l]) => ({ value: v, label: String(l) })),
      onPick: (v) => mutateDay(date, (r) => { r.naps = [...(r.naps ?? []), Number(v)]; }, `Nap logged · ${napLabel(Number(v))} · ${whenLabel(date)}`),
    });
  }
  function removeNap() {
    const naps = data.days[date]?.naps ?? [];
    if (!naps.length) return;
    mutateDay(date, (r) => { r.naps = (r.naps ?? []).slice(0, -1); if (!r.naps.length) delete r.naps; }, "Nap removed");
  }

  const set = (fn: (r: DayRecord) => void) => mutateDay(date, fn);

  return { bump, setDose, editTime, bedNow, wakeNow, takeDose, doseMenu, skipDose, mealNow, addNap, removeNap, set };
}
