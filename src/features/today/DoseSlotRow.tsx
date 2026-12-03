/**
 * One dose on Today, from your schedule: "Taken now / Skip", then its time and on-time/late status.
 * "Some days" doses first ask whether they are due today.
 */
import { today } from "../../domain/dates";
import { doseLog, isDue, scheduleOf, setDue, usualOf } from "../../domain/schedule";
import type { DoseSlot } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { useActions } from "./useActions";
import { t } from "../../i18n";

const Check = ({ k }: { k: string }) => (
  <svg key={k} className="check-draw" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

/** "Before First meal", "Usually 08:00". */
export function whenText(slot: DoseSlot, mealName: (id: string) => string, usual?: string): string {
  if (slot.meal) return t(slot.meal.rel === "before" ? "Before {meal}" : "After {meal}", { meal: mealName(slot.meal.id) });
  return usual ? t("Usually {time}", { time: usual }) : "";
}

export function DoseSlotRow({ slot, r }: { slot: DoseSlot; r: DayRecord }) {
  const a = useActions();
  const { data, date, mutateDay } = useMojo();
  const sc = scheduleOf(data.settings);
  const mealName = (id: string) => t(sc.meals.find((m) => m.id === id)?.name ?? "Meal");
  const name = t(slot.name);

  if (slot.days === "some" && !isDue(r, slot)) {
    return (
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t("{dose} today?", { dose: name })}</span>
        <div className="row">
          <Chip pressed={false} onClick={() => mutateDay(date, (x) => setDue(x, slot, true))}>{t("Yes")}</Chip>
          <Chip pressed={r.dueOn?.[slot.id] === false || (slot.id === "noon" && r.noonOn === false)} onClick={() => mutateDay(date, (x) => setDue(x, slot, false))}>{t("No")}</Chip>
        </div>
      </div>
    );
  }

  const log = doseLog(r, slot.id);
  const st = log.st;
  const sub = log.t
    ? `${t("Taken at {time}", { time: log.t })} · ${t(st === "Late" ? "late" : "on time")}`
    : st ? t(st) : whenText(slot, mealName, usualOf(slot, sc));
  return (
    <div className="field between">
      <div className="row" style={{ gap: 10 }}>
        {(st === "Taken" || st === "Late") && <Check k={`${slot.id}${log.t ?? ""}`} />}
        <div className="col"><span style={{ fontWeight: 600 }}>{name}</span><span className="small muted">{sub}</span></div>
      </div>
      {st ? (
        <div className="row">
          {slot.days === "some" && <button className="link" onClick={() => mutateDay(date, (x) => setDue(x, slot, false))}>{t("Not today")}</button>}
          <button className="link" onClick={() => a.doseMenu(slot.id)}>{t("Edit")}</button>
        </div>
      ) : (
        <div className="row">
          <button className="link" onClick={() => a.skipDose(slot.id)}>{t("Skip")}</button>
          <button className="btn primary" onClick={() => a.takeDose(slot.id)}>{t(date === today() ? "Taken now" : "Add time")}</button>
        </div>
      )}
    </div>
  );
}
