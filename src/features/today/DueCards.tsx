/** Reminders on Today: a questionnaire that's due, and a backup that's due. Each is one tap. */
import { diffDays, fmtDate, today } from "../../domain/dates";
import { dueScales } from "../../domain/scales";
import { gapDays } from "../../domain/rules";
import { useMojo } from "../../state/store";
import { backupDue, useBackup } from "../backup/useBackup";
import { openScale } from "../scales/ScalesPage";
import { t } from "../../i18n";

/** Short list of day names: "Tue 1 and Wed 2", or "5 days". */
function dayList(ds: string[]): string {
  if (ds.length > 4) return t("{n} days", { n: ds.length });
  const names = ds.map((d) => fmtDate(d, { weekday: "long" }));
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} ${t("and")} ${names[names.length - 1]}`;
}

export function DueCards() {
  const { data, setDate, recallOnFill, updateSettings } = useMojo();
  const save = useBackup();
  const t0 = today();
  const due = dueScales(data.scales, data.settings, t0);
  const bk = backupDue(data, t0);
  // Questionnaires: weekly, from day 7 of using Mojo (or right away before an appointment).
  const started = Object.keys(data.days).sort()[0];
  const showScales = due.ids.length > 0 && (due.forAppt || (started && diffDays(started, t0) >= 6) || data.scales.length > 0);
  const gaps = data.settings.gapDismissed === t0 ? [] : gapDays(data.days, t0, data.settings.gapDays ?? 7);
  if (!showScales && !bk.due && !gaps.length) return null;
  return (
    <>
      {gaps.length > 0 && (
        <div className="banner">
          <div className="col">
            <strong className="s13">{t("No pressure about {days}. Want to fill in the basics?", { days: dayList(gaps) })}</strong>
            <span className="small muted">{t("Even just bedtime and mood helps. They'll be tagged [recalled], since you're filling them in from memory.")}</span>
          </div>
          <div className="row" style={{ justifyContent: "flex-end", gap: 14 }}>
            <button className="link" onClick={() => updateSettings({ gapDismissed: t0 })}>{t("Not now")}</button>
            <button className="btn primary" onClick={() => { recallOnFill(gaps); setDate(gaps[0]); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{t("Fill in {day}", { day: fmtDate(gaps[0], { weekday: "short" }) })}</button>
          </div>
        </div>
      )}
      {showScales && (
        <div className="banner">
          <div className="between">
            <div className="col">
              <strong className="s13">{due.forAppt ? t("Before your appointment ({date})", { date: fmtDate(data.settings.nextAppt, { weekday: "short", day: "numeric", month: "short" }) }) : t("Weekly check")}</strong>
              <span className="small muted">{due.ids.join(", ")} · {t("about 3 minutes")}</span>
            </div>
            <button className="btn primary" onClick={() => openScale(due.ids[0])}>{t("Start")}</button>
          </div>
        </div>
      )}
      {bk.due && (
        <div className="banner">
          <div className="between">
            <div className="col"><strong className="s13">{t("Back up to Google Drive")}</strong><span className="small muted">{t(bk.why, { n: bk.age })}</span></div>
            <button className="btn primary" onClick={() => save("drive")}>{t("Back up")}</button>
          </div>
        </div>
      )}
    </>
  );
}
