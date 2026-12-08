/**
 * "Going to bed" at the end of the Evening section: the last tap of the day. It saves the bedtime to the
 * night's row (the day you wake up) and starts sleeping mode, so you don't have to remember it in the morning.
 * The morning shows it again to confirm or correct.
 */
import { addDays, fmtDate, nowHM, today } from "../../domain/dates";
import { toMinutes } from "../../domain/dates";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export function BedTonight() {
  const { data, date, mutateDay, openSheet, setSleepingRow } = useMojo();
  const isToday = date === today();
  // Tonight's row is tomorrow's, unless it's already past midnight (before 06:00), when it's today's.
  const afterMidnight = toMinutes(nowHM()) < 6 * 60;
  const row = isToday ? (data.sleepingRow ?? (afterMidnight ? today() : addDays(today(), 1))) : addDays(date, 1);
  const goToBed = () => {
    const tm = nowHM();
    setSleepingRow(row);
    mutateDay(row, (x) => { x.bed = tm; }, t("Good night · bedtime {time}", { time: tm }));
  };
  const bed = data.days[row]?.bed;
  const edit = () => openSheet({
    type: "time", title: t("Went to bed at"), value: bed ?? nowHM(),
    onSave: (tm) => mutateDay(row, (x) => { x.bed = tm; }, t("Bedtime {time} · saved for {date}", { time: tm, date: fmtDate(row, { weekday: "short", day: "numeric" }) })),
    onClear: bed ? () => mutateDay(row, (x) => { delete x.bed; }) : undefined,
  });
  if (bed) {
    return (
      <div className="bedcard">
        <span className="col"><strong>{t("Bedtime {time}", { time: bed })}</strong><span className="small">{t(data.sleepingRow ? "Sleeping mode is on. Tap \"I'm up\" in the morning." : "Saved for the night's row.")}</span></span>
        <button className="link" onClick={edit}>{t("Edit")}</button>
      </div>
    );
  }
  return (
    <div className="col" style={{ gap: 6 }}>
      {isToday
        ? <button className="btn primary block" onClick={goToBed}>{t("Going to bed now")}</button>
        : <button className="btn block" onClick={edit}>{t("Set the bedtime for that night")}</button>}
      <span className="small muted">{t("The last tap of the day. Night wake-ups and pees then go to the next morning's row.")}</span>
    </div>
  );
}
