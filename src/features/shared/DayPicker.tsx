/** Previous day · pick a day · next day. Shared by Today, Mood and Anxiety: they all edit the same selected day. */
import { addDays, fmtDate, today } from "../../domain/dates";
import { useMojo } from "../../state/store";
import { Icon } from "../../ui/Icons";
import { t } from "../../i18n";

export function dayLabel(date: string, t0 = today()): string {
  return (date === t0 ? t("Today") + ", " : date === addDays(t0, -1) ? t("Yesterday") + ", " : "") +
    fmtDate(date, date < addDays(t0, -1) ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long" });
}

export function DayPicker() {
  const { date, setDate, openSheet } = useMojo();
  const t0 = today();
  const label = dayLabel(date, t0);
  return (
    <div className="row">
      <button className="iconbtn" onClick={() => setDate(addDays(date, -1))} aria-label={t("Previous day")}><Icon.left /></button>
      <button className="btn" onClick={() => openSheet({ type: "calendar" })} aria-label={`Pick the day you are logging, now ${label}`}
        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "var(--field)" }}>
        <Icon.cal /><span>{label}</span>
      </button>
      <button className="iconbtn" onClick={() => date < t0 && setDate(addDays(date, 1))} disabled={date >= t0} aria-label={t("Next day")}><Icon.right /></button>
    </div>
  );
}
