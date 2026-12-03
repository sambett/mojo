/**
 * Settings card: your meals and your doses, as two lists. Tap one to change it, or add your own.
 * Any dose works: a name and a time (or before / after a meal). The Excel row follows the time of day.
 */
import { useState } from "react";
import { MAX_DOSES, MAX_MEALS, excelColumnOf, legacyFields, newSlotId, scheduleOf } from "../../domain/schedule";
import type { DoseSlot, MealSlot, Schedule } from "../../domain/schedule";
import { useMojo } from "../../state/store";
import { SelectButton } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";
import { DoseForm } from "./schedule/DoseForm";
import { MealForm } from "./schedule/MealForm";
import { SlotRow } from "./schedule/SlotRow";

const LATE_OPTIONS = [30, 45, 60, 90, 120];
type Editing = { kind: "meal" | "dose"; id: string; isNew?: boolean } | null;

export function ScheduleSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const s = data.settings;
  const sc = scheduleOf(s);
  const [editing, setEditing] = useState<Editing>(null);
  const save = (next: Schedule) => { updateSettings({ schedule: next, ...legacyFields(next) }); setEditing(null); };
  const upsert = <T extends { id: string }>(list: T[], x: T) => (list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [...list, x]);

  const mealName = (id: string) => t(sc.meals.find((m) => m.id === id)?.name ?? "meal");
  const doseDetail = (d: DoseSlot) => [
    d.meal ? t(d.meal.rel === "before" ? "Before {meal}" : "After {meal}", { meal: mealName(d.meal.id) }) : d.time,
    t(d.days === "some" ? "some days" : "every day"),
    t("Excel: {c}", { c: t(excelColumnOf(d)) }),
  ].join(" · ");

  const removeMeal = (m: MealSlot) => {
    if (sc.doses.some((d) => d.meal?.id === m.id)) return openSheet({ type: "msg", title: t("This meal has doses"), text: t("Change or remove the doses tied to it first.") });
    openSheet({ type: "confirm", title: t("Remove {name}?", { name: t(m.name) }), text: t("Times you already logged stay in your backups."), confirmLabel: t("Remove"), danger: true,
      onConfirm: () => save({ ...sc, meals: sc.meals.filter((x) => x.id !== m.id) }) });
  };
  const removeDose = (d: DoseSlot) => openSheet({ type: "confirm", title: t("Remove {name}?", { name: t(d.name) }), text: t("Doses you already logged stay in your backups."), confirmLabel: t("Remove"), danger: true,
    onConfirm: () => save({ ...sc, doses: sc.doses.filter((x) => x.id !== d.id) }) });

  const add = (kind: "meal" | "dose") => {
    const full = kind === "meal" ? sc.meals.length >= MAX_MEALS : sc.doses.length >= MAX_DOSES;
    if (full) return openSheet({ type: "msg", title: t("List is full"), text: t(kind === "meal" ? "Remove a meal first." : "Remove a dose first.") });
    setEditing({ kind, id: newSlotId(kind === "meal" ? "m" : "d"), isNew: true });
  };
  const isEditing = (kind: "meal" | "dose", id: string) => editing?.kind === kind && editing.id === id;
  const newMeal: MealSlot | null = editing?.isNew && editing.kind === "meal" ? { id: editing.id, name: "" } : null;
  const newDose: DoseSlot | null = editing?.isNew && editing.kind === "dose" ? { id: editing.id, name: "", time: "08:00", days: "daily" } : null;

  return (
    <Fold title={t("Meals and medicines")} summary={t("{m} meals · {d} doses", { m: sc.meals.length, d: sc.doses.length })}>
      <span className="s13 muted">{t("Set them up the way your day really goes. Today shows each dose in the right place.")}</span>

      <span className="lab">{t("Meals")}</span>
      <div className="list">
        {sc.meals.map((m) => isEditing("meal", m.id)
          ? <MealForm key={m.id} meal={m} onCancel={() => setEditing(null)} onDelete={() => removeMeal(m)} onSave={(x) => save({ ...sc, meals: upsert(sc.meals, x) })} />
          : <SlotRow key={m.id} title={t(m.name)} detail={m.time ?? t("No usual time")} onEdit={() => setEditing({ kind: "meal", id: m.id })} />)}
        {newMeal && <MealForm meal={newMeal} onCancel={() => setEditing(null)} onSave={(x) => save({ ...sc, meals: upsert(sc.meals, x) })} />}
      </div>
      {!editing && <button className="btn" onClick={() => add("meal")}>{t("+ Add a meal")}</button>}

      <span className="lab">{t("Doses")}</span>
      <div className="list">
        {sc.doses.map((d) => isEditing("dose", d.id)
          ? <DoseForm key={d.id} dose={d} meals={sc.meals} onCancel={() => setEditing(null)} onDelete={() => removeDose(d)} onSave={(x) => save({ ...sc, doses: upsert(sc.doses, x) })} />
          : <SlotRow key={d.id} title={t(d.name)} detail={doseDetail(d)} onEdit={() => setEditing({ kind: "dose", id: d.id })} />)}
        {newDose && <DoseForm dose={newDose} meals={sc.meals} onCancel={() => setEditing(null)} onSave={(x) => save({ ...sc, doses: upsert(sc.doses, x) })} />}
      </div>
      {!editing && <button className="btn" onClick={() => add("dose")}>{t("+ Add a dose")}</button>}

      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Counts as late after")}</span>
        <SelectButton label={t("Counts as late after")} placeholder="" value={t("{n} minutes", { n: s.lateMin })} onClick={() => openSheet({
          type: "list", title: t("Counts as late after"), value: s.lateMin,
          options: LATE_OPTIONS.map((v) => ({ value: v, label: v === 120 ? t("2 hours") : t("{n} minutes", { n: v }) })),
          onPick: (v) => updateSettings({ lateMin: Number(v) }),
        })} />
        <span className="small muted">{t("Excel columns follow the time: before 11:00 is morning, 11:00 to 17:00 noon, later evening. For reminders, set alarms in your phone's clock app.")}</span>
      </div>
    </Fold>
  );
}
