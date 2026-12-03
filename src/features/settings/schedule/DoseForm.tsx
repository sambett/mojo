/**
 * Add or edit one dose: its name, when you take it (a time of your choice, or before / after one of your meals)
 * and whether it's every day or only some days.
 */
import { useState } from "react";
import type { DoseSlot, MealRel, MealSlot } from "../../../domain/schedule";
import { Chip } from "../../../ui/controls";
import { t } from "../../../i18n";
import { FormButtons } from "./SlotRow";

/** Shortcuts for the time; any other time can be typed. */
export const TIME_PRESETS: [string, string][] = [["Morning", "08:00"], ["Noon", "13:00"], ["Afternoon", "17:00"], ["Evening", "21:00"]];
type When = "time" | MealRel;

export function DoseForm({ dose, meals, onSave, onCancel, onDelete }: {
  dose: DoseSlot; meals: MealSlot[]; onSave: (d: DoseSlot) => void; onCancel: () => void; onDelete?: () => void;
}) {
  const [name, setName] = useState(t(dose.name));
  const [when, setWhen] = useState<When>(dose.meal?.rel ?? "time");
  const [time, setTime] = useState(dose.time ?? "08:00");
  const [meal, setMeal] = useState(dose.meal?.id ?? meals[0]?.id ?? "");
  const [some, setSome] = useState(dose.days === "some");
  const options: [When, string][] = [["time", "At a time"], ["before", "Before a meal"], ["after", "After a meal"]];
  const ok = !!name.trim() && (when === "time" ? !!time : !!meal);

  const save = () => onSave({
    id: dose.id,
    name: name.trim() === t(dose.name) ? dose.name : name.trim(),
    ...(when === "time" ? { time } : { meal: { id: meal, rel: when } }),
    days: some ? "some" : "daily",
  });

  return (
    <div className="field col" style={{ gap: 10 }}>
      <input type="text" value={name} maxLength={40} placeholder={t("e.g. Lithium 400 mg")} aria-label={t("Dose name")} onChange={(e) => setName(e.target.value)} />
      <div className="seg" role="group" aria-label={t("When do you take it?")} style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        {options.map(([v, l]) => <button key={v} aria-pressed={when === v} disabled={v !== "time" && !meals.length} onClick={() => setWhen(v)}>{t(l)}</button>)}
      </div>
      {when === "time" ? (
        <>
          <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            {TIME_PRESETS.map(([l, v]) => <Chip key={v} pressed={time === v} onClick={() => setTime(v)}>{`${t(l)} ${v}`}</Chip>)}
          </div>
          <input type="time" value={time} aria-label={t("Time")} onChange={(e) => setTime(e.target.value)} />
        </>
      ) : (
        <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
          {meals.map((m) => <Chip key={m.id} pressed={meal === m.id} onClick={() => setMeal(m.id)}>{t(m.name)}</Chip>)}
        </div>
      )}
      <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
        <button aria-pressed={!some} onClick={() => setSome(false)}>{t("Every day")}</button>
        <button aria-pressed={some} onClick={() => setSome(true)}>{t("Only some days")}</button>
      </div>
      {some && <span className="small muted">{t("Today will ask whether it's due before you log it.")}</span>}
      <FormButtons canSave={ok} onCancel={onCancel} onDelete={onDelete} onSave={save} />
    </div>
  );
}
