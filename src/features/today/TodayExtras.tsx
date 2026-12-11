/** Small touches on Today: Mo nods when you log something, and dots for the days logged this week. */
import { useEffect, useState } from "react";
import { addDays, today } from "../../domain/dates";
import { periodOf } from "../../domain/greeting";
import { weekStart } from "../../domain/series";
import { loggedThisMonth } from "../../domain/visit";
import { useMojo } from "../../state/store";
import { moColor } from "../../theme/palette";
import { Avatar } from "../../ui/Avatar";
import { t } from "../../i18n";

export const NOD_MS = 650;

export function MoNod() {
  const { data, toast } = useMojo();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!toast) return;
    setOn(false);
    const a = window.requestAnimationFrame(() => setOn(true));
    const b = window.setTimeout(() => setOn(false), NOD_MS);
    return () => { window.cancelAnimationFrame(a); window.clearTimeout(b); };
  }, [toast]);
  return (
    <span className={on ? "mo-nod on" : "mo-nod"} aria-hidden="true">
      <Avatar color={moColor(data.settings)} look={data.settings.avatarStyle} period={periodOf(new Date())} size={40} />
    </span>
  );
}

/** Monday to Sunday of this week: a dot per day, filled when something was logged. Nothing resets, nothing is "lost". */
export function WeekDots() {
  const { data } = useMojo();
  const t0 = today();
  const start = weekStart(t0);
  const ds = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const sofar = ds.filter((d) => d <= t0);
  const n = sofar.filter((d) => data.days[d]).length;
  const month = loggedThisMonth(data.days, t0);
  return (
    <div className="row" style={{ gap: 10 }} aria-label={t("{n} of {m} days logged this week", { n, m: sofar.length })}>
      <div className="wdots" aria-hidden="true">
        {ds.map((d) => <i key={d} className={(data.days[d] ? "on" : "") + (d === t0 ? " today" : "")} />)}
      </div>
      <span className="small muted">{t("{n} of {m} days logged this week", { n, m: sofar.length })} · {t("{n} this month", { n: month.n })}</span>
    </div>
  );
}
