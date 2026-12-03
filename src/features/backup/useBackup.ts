/** Saving the CSV backup off the phone (Drive via the share menu, or Downloads). Used by Settings and the reminder on Today. */
import { addDays, diffDays, today } from "../../domain/dates";
import { backupCSV } from "../../domain/backup";
import { decimalSep } from "../../domain/excel";
import type { MojoData } from "../../domain/types";
import { downloadText, isAbort, shareFile } from "../../platform/files";
import { useMojo } from "../../state/store";

export type BackupWhere = "drive" | "phone" | "both";

/** A backup is due when it's older than the chosen interval, or an appointment is close and the last backup is older than 3 days. */
export function backupDue(data: MojoData, t = today()): { due: boolean; why: string; age: number } {
  if (!Object.keys(data.days).length && !data.prescriptions.length && !data.weights.length) return { due: false, why: "", age: 0 };
  const appt = data.settings.nextAppt;
  const apptSoon = !!appt && appt >= t && diffDays(t, appt) <= 2;
  if (!data.lastBackup) return { due: true, why: "You haven't saved a backup off this phone yet.", age: 0 };
  const age = diffDays(data.lastBackup, t);
  if (apptSoon && data.lastBackup < addDays(t, -3)) return { due: true, why: "Your appointment is close: save a fresh copy to bring along.", age };
  if (age >= (data.settings.backupEvery || 7)) return { due: true, why: "Last backup {n} days ago.", age };
  return { due: false, why: "", age };
}

export function useBackup() {
  const { data, openSheet, setLastBackup } = useMojo();
  const count = Object.keys(data.days).length;
  return async function saveBackup(where: BackupWhere) {
    const name = `mojo-backup-${today()}.csv`;
    const csv = backupCSV(data, decimalSep(data.settings));
    const ok = () => { setLastBackup(today()); openSheet({ type: "msg", title: "Backup saved", text: `${name} has everything logged so far (${count} ${count === 1 ? "day" : "days"}, prescriptions, weights and questionnaires).` }); };
    const fail = () => openSheet({ type: "msg", title: "Backup not saved", text: "Saving was cancelled or is not available here. Try again." });
    try {
      if (where === "phone") await downloadText(name, csv, "text/csv");
      else if (where === "drive") {
        try { await shareFile(name, csv, "text/csv"); } catch (e) { if (isAbort(e)) return fail(); await downloadText(name, csv, "text/csv"); }
      } else {
        await downloadText(name, csv, "text/csv");
        try { await shareFile(name, csv, "text/csv"); } catch { /* the download already worked */ }
      }
      ok();
    } catch { fail(); }
  };
}
