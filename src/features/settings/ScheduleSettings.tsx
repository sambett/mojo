/**
 * Settings card: your meals and doses. Each dose has a usual time or is tied to a meal (before / after),
 * and is taken every day or only on some days. Built-in slots keep filling their Excel columns.
 */
import { EXCEL_DOSE_COLUMN, EXCEL_MEAL_COLUMN, MAX_DOSES, MAX_MEALS, legacyFields, newSlotId, scheduleOf } from "../../domain/schedule";
import type { DoseSlot, MealSlot, Schedule } from "../../domain/schedule";
import { useMojo } from "../../state/store";
import { Chip, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { t } from "../../i18n";

const LATE_OPTIONS = [30, 45, 60, 90, 120];

function NameField({ value, label, onSave }: { value: string; label: string; onSave: (v: string) => void }) {
  return (
    <input type="text" key={value} aria-label={label} defaultValue={t(value)} maxLength={40}
      onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== t(value)) onSave(v); }} />
  );
}

export function ScheduleSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const s = data.settings;
  const sc = scheduleOf(s);
  const save = (next: Schedule) => updateSettings({ schedule: next, ...legacyFields(next) });
  const setMeal = (id: string, patch: Partial<MealSlot>) => save({ ...sc, meals: sc.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const setDose = (id: string, patch: Partial<DoseSlot>) => save({ ...sc, doses: sc.doses.map((d) => (d.id === id ? { ...d, ...patch } : d)) });
  const full = (title: string) => openSheet({ type: "msg", title: t("List is full"), text: t(title) });

  const addMeal = () => sc.meals.length >= MAX_MEALS ? full("Remove a meal first.")
    : save({ ...sc, meals: [...sc.meals, { id: newSlotId("m"), name: t("Meal {n}", { n: sc.meals.length + 1 }) }] });
  const addDose = () => sc.doses.length >= MAX_DOSES ? full("Remove a dose first.")
    : save({ ...sc, doses: [...sc.doses, { id: newSlotId("d"), name: t("Dose {n}", { n: sc.doses.length + 1 }), time: "12:00", days: "daily" }] });

  const removeMeal = (m: MealSlot) => {
    if (sc.doses.some((d) => d.meal?.id === m.id)) return openSheet({ type: "msg", title: t("This meal has doses"), text: t("Change or remove the doses tied to it first.") });
    openSheet({ type: "confirm", title: t("Remove {name}?", { name: t(m.name) }), text: t("Times you already logged stay in your backups."), confirmLabel: t("Remove"), danger: true,
      onConfirm: () => save({ ...sc, meals: sc.meals.filter((x) => x.id !== m.id) }) });
  };
  const removeDose = (d: DoseSlot) => openSheet({ type: "confirm", title: t("Remove {name}?", { name: t(d.name) }), text: t("Doses you already logged stay in your backups."), confirmLabel: t("Remove"), danger: true,
    onConfirm: () => save({ ...sc, doses: sc.doses.filter((x) => x.id !== d.id) }) });

  const pickTime = (title: string, value: string | undefined, onSave: (v: string) => void, onClear?: () => void) =>
    openSheet({ type: "time", title, value: value ?? "12:00", onSave, onClear });

  /** "At a time" or "Before / after <meal>" for one dose. */
  const pickWhen = (d: DoseSlot) => openSheet({
    type: "list", title: t("When do you take it?"), value: d.meal ? `${d.meal.rel}:${d.meal.id}` : "time",
    options: [{ value: "time", label: t("At a set time") }, ...sc.meals.flatMap((m) => (["before", "after"] as const).map((rel) => ({
      value: `${rel}:${m.id}`, label: t(rel === "before" ? "Before {meal}" : "After {meal}", { meal: t(m.name) }),
    })))],
    onPick: (v) => {
      if (v === "time") return setDose(d.id, { meal: undefined, time: d.time ?? "12:00" });
      const [rel, id] = String(v).split(":");
      setDose(d.id, { meal: { id, rel: rel as "before" | "after" }, time: undefined });
    },
  });
  const whenLabel = (d: DoseSlot) => {
    if (!d.meal) return t("At a set time");
    const m = sc.meals.find((x) => x.id === d.meal!.id);
    return t(d.meal.rel === "before" ? "Before {meal}" : "After {meal}", { meal: t(m?.name ?? "meal") });
  };

  const row = { gap: 8, paddingTop: 10, borderTop: "1px solid var(--divider)" } as const;
  return (
    <section className="card pad col" style={{ gap: 12 }}>
      <div className="col"><h2>{t("Meals and medicines")}</h2><span className="s13 muted">{t("Set them up the way your day really goes. Today shows each dose in the right place.")}</span></div>

      <span className="lab">{t("Meals")}</span>
      {sc.meals.map((m) => (
        <div key={m.id} className="col" style={row}>
          <div className="row" style={{ gap: 8 }}>
            <NameField value={m.name} label={t("Meal name")} onSave={(name) => setMeal(m.id, { name })} />
            <button className="link" aria-label={t("Remove {name}?", { name: t(m.name) })} onClick={() => removeMeal(m)}>×</button>
          </div>
          <SelectButton label={t("Usual time")} placeholder={t("Usual time (optional)")} value={m.time} icon={<Icon.clock />}
            onClick={() => pickTime(t("Usual time"), m.time, (time) => setMeal(m.id, { time }), () => setMeal(m.id, { time: undefined }))} />
          {EXCEL_MEAL_COLUMN[m.id] && <span className="small muted">{t("Excel column: {c}", { c: t(EXCEL_MEAL_COLUMN[m.id]) })}</span>}
        </div>
      ))}
      <button className="btn" onClick={addMeal}>{t("+ Add a meal")}</button>

      <span className="lab" style={{ marginTop: 8 }}>{t("Doses")}</span>
      {sc.doses.map((d) => (
        <div key={d.id} className="col" style={row}>
          <div className="row" style={{ gap: 8 }}>
            <NameField value={d.name} label={t("Dose name")} onSave={(name) => setDose(d.id, { name })} />
            <button className="link" aria-label={t("Remove {name}?", { name: t(d.name) })} onClick={() => removeDose(d)}>×</button>
          </div>
          <div className="grid2">
            <SelectButton label={t("When do you take it?")} placeholder="" value={whenLabel(d)} onClick={() => pickWhen(d)} />
            {!d.meal && <SelectButton label={t("Usual time")} placeholder="" value={<span className="num">{d.time}</span>} icon={<Icon.clock />}
              onClick={() => pickTime(t("Usual time"), d.time, (time) => setDose(d.id, { time }))} />}
          </div>
          <Chip check pressed={d.days === "some"} onClick={() => setDose(d.id, { days: d.days === "some" ? "daily" : "some" })}>{t("Only on some days")}</Chip>
          {EXCEL_DOSE_COLUMN[d.id] && <span className="small muted">{t("Excel column: {c}", { c: t(EXCEL_DOSE_COLUMN[d.id]) })}</span>}
        </div>
      ))}
      <button className="btn" onClick={addDose}>{t("+ Add a dose")}</button>

      <div className="col" style={{ ...row, gap: 6 }}>
        <span className="lab">{t("Counts as late after")}</span>
        <SelectButton label={t("Counts as late after")} placeholder="" value={t("{n} minutes", { n: s.lateMin })} onClick={() => openSheet({
          type: "list", title: t("Counts as late after"), value: s.lateMin,
          options: LATE_OPTIONS.map((v) => ({ value: v, label: v === 120 ? t("2 hours") : t("{n} minutes", { n: v }) })),
          onPick: (v) => updateSettings({ lateMin: Number(v) }),
        })} />
        <span className="small muted">{t("For reminders, set alarms in your phone's clock app.")}</span>
      </div>
    </section>
  );
}
