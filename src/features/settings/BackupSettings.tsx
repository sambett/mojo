/** Settings card: save a CSV backup, restore one, and how often to be reminded. */
import { useRef } from "react";
import { fmtDate } from "../../domain/dates";
import { readBackup } from "../../domain/backup";
import { useMojo } from "../../state/store";
import { Fold } from "../../ui/Fold";
import { useBackup } from "../backup/useBackup";
import type { BackupWhere } from "../backup/useBackup";
import { t } from "../../i18n";

export function BackupSettings() {
  const { data, updateSettings, openSheet, mergeRestore } = useMojo();
  const s = data.settings;
  const fileRef = useRef<HTMLInputElement>(null);
  const count = Object.keys(data.days).length;
  const save = useBackup();
  const saveBackup = (where: string) => save(where as BackupWhere);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      let n = 0;
      let res = readBackup("");
      try {
        res = readBackup(String(fr.result));
        n = res.count;
        if (n) mergeRestore(res);
      } catch { n = 0; }
      openSheet({ type: "msg", title: n ? t("Restored") : t("Nothing restored"), text: n ? t("{d} days, {p} prescriptions, {w} weights and {q} questionnaires are back in Mojo. Charts are filled in again.", { d: Object.keys(res.days).length, p: res.prescriptions.length, w: res.weights.length, q: res.scales.length }) : "That file doesn't look like a Mojo backup." });
    };
    fr.readAsText(f);
  };

  return (
    <Fold title={t("Backup")} summary={t("{n} days stored · last backup: {date}", { n: count, date: data.lastBackup ? fmtDate(data.lastBackup, { day: "numeric", month: "long" }) : t("never") })}>
      <div className="grid2">
        <button className="btn primary" onClick={() => openSheet({
          type: "list", title: t("Save backup to"), sub: t("One file with every day logged so far. Keep the newest one."), value: "drive", confirmLabel: t("Save"),
          options: [
            { value: "drive", label: t("Google Drive"), hint: t("Recommended: opens the share menu, pick Drive.") },
            { value: "phone", label: t("This phone (Downloads)"), hint: t("Quick, but lost if the phone is reset or lost.") },
            { value: "both", label: t("Both"), hint: t("Saves to Downloads, then opens the share menu for Drive.") },
          ],
          onPick: (v) => saveBackup(String(v)),
        })}>{t("Save backup (CSV)")}</button>
        <button className="btn" onClick={() => openSheet({
          type: "list", title: t("Restore from"), sub: t("Your days come back into Mojo, and Charts fill in again. Days in the file replace the same days here."), value: "drive", confirmLabel: t("Choose file"),
          options: [
            { value: "drive", label: t("Google Drive"), hint: t("In the file picker, open Drive from the side menu.") },
            { value: "phone", label: t("This phone (Downloads)"), hint: t("Pick a backup saved in Downloads.") },
          ],
          onPick: () => fileRef.current?.click(),
        })}>{t("Restore from CSV")}</button>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Remind me to back up to Drive")}</span>
        <div className="seg">
          {([[3, "Every 3 days"], [7, "Weekly"], [14, "Every 2 weeks"]] as const).map(([v, l]) => (
            <button key={v} aria-pressed={(s.backupEvery || 7) === v} onClick={() => updateSettings({ backupEvery: v })}>{t(l)}</button>
          ))}
        </div>
        <span className="small muted">{t("The reminder shows on Today, and before your appointment: one tap opens the share menu, pick Drive.")}</span>
      </div>
      <p className="small muted">{t("Each backup is one complete CSV file with every day so far, one row per day, in the same Excel columns as before. Prescriptions, weights, side effects and questionnaires are extra rows at the bottom. Keep the newest one. It opens in Excel.")}</p>
      <input ref={fileRef} id="restoreFile" type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
    </Fold>
  );
}
