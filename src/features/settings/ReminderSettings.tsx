/** Settings card: calendar reminders. Mojo writes a calendar file; the phone's calendar does the reminding, offline. */
import { DEFAULT_REMINDERS, activeReminders, buildIcs, reminderList } from "../../domain/reminders";
import { today } from "../../domain/dates";
import { downloadText, isAbort, shareFile } from "../../platform/files";
import { useMojo } from "../../state/store";
import { Chip, SelectButton } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

export function ReminderSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const s = data.settings;
  const prefs = { ...DEFAULT_REMINDERS, ...s.reminders };
  const all = reminderList(s), active = activeReminders(s);
  const save = (patch: Partial<typeof prefs>) => updateSettings({ reminders: { ...prefs, ...patch } });
  const toggle = (id: string) => save({ off: prefs.off.includes(id) ? prefs.off.filter((x) => x !== id) : [...prefs.off, id] });
  const pickTime = (title: string, key: "logTime" | "bedTime") => openSheet({ type: "time", title, value: prefs[key], onSave: (v) => save({ [key]: v }) });
  const make = async () => {
    const ics = buildIcs(active, today());
    try { await shareFile("mojo-reminders.ics", ics, "text/calendar"); }
    catch (e) { if (!isAbort(e)) await downloadText("mojo-reminders.ics", ics, "text/calendar"); }
  };
  return (
    <Fold title={t("Reminders")} summary={t("{n} daily reminders in your calendar file", { n: active.length })}>
      <p className="s13 muted">{t("Mojo can't send notifications by itself: it keeps everything on your phone. Instead it makes a calendar file. Open it once and your phone's calendar reminds you every day, even offline.")}</p>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        {all.map((r) => <Chip key={r.id} pressed={!prefs.off.includes(r.id)} check onClick={() => toggle(r.id)}>{`${t(r.title)} · ${r.time}`}</Chip>)}
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Evening log reminder")}</span>
        <SelectButton label="Evening log reminder" placeholder="" value={prefs.logTime} onClick={() => pickTime(t("Evening log reminder"), "logTime")} />
        <span className="lab">{t("Bedtime reminder")}</span>
        <SelectButton label="Bedtime reminder" placeholder="" value={prefs.bedTime} onClick={() => pickTime(t("Bedtime reminder"), "bedTime")} />
      </div>
      <button className="btn primary block" onClick={make} disabled={!active.length}>{t("Add to my calendar")}</button>
      <span className="small muted">{t("Doses tied to a meal have no fixed time, so they aren't included. If you change a time later, make the file again and delete the old reminders from your calendar.")}</span>
    </Fold>
  );
}
