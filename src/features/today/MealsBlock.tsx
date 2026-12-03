/** Meals from your schedule (log the time), with the doses tied to them right below. */
import { mealDosesStatus, mealTime, scheduleOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { SelectButton } from "../../ui/controls";
import { DoseSlotRow } from "./DoseSlotRow";
import { useActions } from "./useActions";
import { t } from "../../i18n";

export function MealsBlock({ r, past, showMeals }: { r: DayRecord; past: boolean; showMeals: boolean }) {
  const a = useActions();
  const { data } = useMojo();
  const sc = scheduleOf(data.settings);
  const mealDoses = sc.doses.filter((d) => d.meal);
  if (!(showMeals && sc.meals.length) && !mealDoses.length) return null;
  const status = mealDosesStatus(r, sc);
  return (
    <div className="col" style={{ gap: 12, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
      {showMeals && sc.meals.length > 0 && (
        <div className="grid2">
          {sc.meals.map((m) => {
            const v = mealTime(r, m.id);
            return (
              <div key={m.id} className="col" style={{ gap: 6 }}>
                <span className="lab">{t(m.name)}</span>
                {v ? <SelectButton value={<span className="num" style={{ fontWeight: 600 }}>{v}</span>} placeholder="" label={`${t(m.name)} ${v}`} onClick={() => a.editMealTime(m.id)} />
                  : <button className="btn dashed" onClick={() => a.mealNow(m.id)}>{t(past ? "Set time" : "Log now")}</button>}
              </div>
            );
          })}
        </div>
      )}
      {mealDoses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
      {mealDoses.length > 0 && <span className="small muted">{t("Excel gets one status for meal pills: {s}", { s: status ? t(status) : t("not set yet") })}</span>}
    </div>
  );
}
