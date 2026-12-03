/** Reminders on Today: a questionnaire that's due, and a backup that's due. Each is one tap. */
import { diffDays, fmtDate, today } from "../../domain/dates";
import { dueScales } from "../../domain/scales";
import { useMojo } from "../../state/store";
import { backupDue, useBackup } from "../backup/useBackup";
import { openScale } from "../scales/ScalesPage";

export function DueCards() {
  const { data } = useMojo();
  const save = useBackup();
  const t = today();
  const due = dueScales(data.scales, data.settings, t);
  const bk = backupDue(data, t);
  // Questionnaires: weekly, from day 7 of using Mojo (or right away before an appointment).
  const started = Object.keys(data.days).sort()[0];
  const showScales = due.ids.length > 0 && (due.forAppt || (started && diffDays(started, t) >= 6) || data.scales.length > 0);
  if (!showScales && !bk.due) return null;
  return (
    <>
      {showScales && (
        <div className="banner">
          <div className="between">
            <div className="col">
              <strong className="s13">{due.forAppt ? `Before your appointment (${fmtDate(data.settings.nextAppt, { weekday: "short", day: "numeric", month: "short" })})` : "Weekly check"}</strong>
              <span className="small muted">{due.ids.join(", ")} · about 3 minutes</span>
            </div>
            <button className="btn primary" onClick={() => openScale(due.ids[0])}>Start</button>
          </div>
        </div>
      )}
      {bk.due && (
        <div className="banner">
          <div className="between">
            <div className="col"><strong className="s13">Back up to Google Drive</strong><span className="small muted">{bk.why}</span></div>
            <button className="btn primary" onClick={() => save("drive")}>Back up</button>
          </div>
        </div>
      )}
    </>
  );
}
