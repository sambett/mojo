/** Add or edit one meal: a name and, if you like, its usual time. */
import { useState } from "react";
import type { MealSlot } from "../../../domain/schedule";
import { t } from "../../../i18n";
import { FormButtons } from "./SlotRow";

export function MealForm({ meal, onSave, onCancel, onDelete }: { meal: MealSlot; onSave: (m: MealSlot) => void; onCancel: () => void; onDelete?: () => void }) {
  const [name, setName] = useState(t(meal.name));
  const [time, setTime] = useState(meal.time ?? "");
  return (
    <div className="field col" style={{ gap: 10 }}>
      <input type="text" value={name} maxLength={40} placeholder={t("e.g. Breakfast")} aria-label={t("Meal name")} onChange={(e) => setName(e.target.value)} />
      <label className="lab" htmlFor={`mt-${meal.id}`}>{t("Usual time (optional)")}</label>
      <input id={`mt-${meal.id}`} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      <FormButtons canSave={!!name.trim()} onCancel={onCancel} onDelete={onDelete}
        onSave={() => onSave({ ...meal, name: name.trim() === t(meal.name) ? meal.name : name.trim(), time: time || undefined })} />
    </div>
  );
}
