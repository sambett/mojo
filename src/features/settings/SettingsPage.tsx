import { useEffect, useRef, useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { readBackup } from "../../domain/backup";
import { decimalSep } from "../../domain/excel";
import { useBackup } from "../backup/useBackup";
import { LANGS } from "../../i18n";
import { LockSettings } from "../lock/LockSettings";
import { SignsSettings } from "./SignsSettings";
import type { BackupWhere } from "../backup/useBackup";
import { KEEP_DAYS, listSnapshots, readSnapshot } from "../../platform/snapshots";
import type { SnapshotInfo } from "../../platform/snapshots";
import type { Settings, ThemeChoice } from "../../domain/types";
import { MEAL_PILLS } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip, PageHeader, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { Avatar, AVATAR_COLORS, AVATAR_STYLES } from "../../ui/Avatar";
import type { AvatarColor } from "../../domain/types";
import { periodOf } from "../../domain/greeting";
import { moColor } from "../../theme/palette";
import { t } from "../../i18n";

/** Your name and Mo's colour, for the welcome screen. */
function YouSettings({ showWelcomeToggle = true }: { showWelcomeToggle?: boolean }) {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const period = periodOf(new Date());
  return (
    <section className="card pad col" style={{ gap: 14 }}>
      <div className="col"><h2>{t("You")}</h2><span className="s13 muted">{t("For the welcome screen when you open Mojo")}</span></div>
      <div className="col" style={{ gap: 6 }}>
        <label className="lab" htmlFor="yourName">{t("What should Mojo call you?")}</label>
        <input id="yourName" type="text" value={s.name} maxLength={30} placeholder={t("Your name")} onChange={(e) => updateSettings({ name: e.target.value })} />
      </div>
      <div className="mo-preview"><Avatar color={moColor(s)} look={s.avatarStyle} period={period} size={110} animate /></div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Mo's style")}</span>
        <div className="pick-row">
          {AVATAR_STYLES.map(([k, label]) => (
            <button key={k} className="avatar-pick" aria-pressed={s.avatarStyle === k} onClick={() => updateSettings({ avatarStyle: k })} aria-label={label}>
              <Avatar color={moColor(s)} look={k} period={period === "night" ? "afternoon" : period} size={46} />
              <span className="small">{t(label)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Mo's colour")}</span>
        <div className="pick-row">
          {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((c) => (
            <button key={c} className="avatar-pick" aria-pressed={moColor(s) === c} onClick={() => updateSettings({ avatar: c, autoColor: "off" })} aria-label={AVATAR_COLORS[c].label}>
              <span className="swatch" style={{ background: `radial-gradient(circle at 35% 30%, ${AVATAR_COLORS[c].light}, ${AVATAR_COLORS[c].body} 50%, ${AVATAR_COLORS[c].shade})` }} />
              <span className="small">{t(AVATAR_COLORS[c].label)}</span>
            </button>
          ))}
        </div>
        <span className="small muted">{t("The whole app takes Mo's colour.")}</span>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Fresh look")}</span>
        <div className="seg">
          {([["off", "Off"], ["daily", "Every day"], ["weekly", "Every week"]] as const).map(([v, l]) => (
            <button key={v} aria-pressed={(s.autoColor ?? "off") === v} onClick={() => updateSettings({ autoColor: v })}>{t(l)}</button>
          ))}
        </div>
        <span className="small muted">{t("Mo changes colour by itself, starting from yours. Picking a colour turns this off.")}</span>
      </div>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t("Vibrate on tap")}</span>
        <div className="row">
          <Chip pressed={s.haptics !== false} onClick={() => updateSettings({ haptics: true })}>{t("Yes")}</Chip>
          <Chip pressed={s.haptics === false} onClick={() => updateSettings({ haptics: false })}>{t("No")}</Chip>
        </div>
      </div>
      {showWelcomeToggle && (
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Welcome screen")}</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
            {([[true, "Show"], [false, "Skip, open Today"]] as const).map(([v, l]) => (
              <button key={l} aria-pressed={(s.welcome !== false) === v} onClick={() => updateSettings({ welcome: v })}>{t(l)}</button>
            ))}
          </div>
          <span className="small muted">{t("Shows every time you open Mojo, and when you come back after a minute away.")}</span>
        </div>
      )}
    </section>
  );
}

type TimeKey = "amTime" | "pmTime" | "noonTime";

/** Dose times, meal pills and glass size. Shown on first launch (setup) and inside Settings. */
function CoreSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const s = data.settings;
  const time = (k: TimeKey, title: string) => openSheet({ type: "time", title, value: s[k], onSave: (t) => updateSettings({ [k]: t } as Partial<Settings>) });
  const timeField = (k: TimeKey, label: string, title: string) => (
    <div className="col" style={{ gap: 6 }}>
      <span className="lab">{t(label)}</span>
      <SelectButton label={`${label} dose time, now ${s[k]}`} placeholder="" value={<span className="num" style={{ fontWeight: 600, fontSize: 17 }}>{s[k]}</span>} icon={<Icon.clock />} onClick={() => time(k, title)} />
    </div>
  );
  return (
    <>
      <section className="card pad col" style={{ gap: 14 }}>
        <div className="col"><h2>{t("Usual dose times")}</h2><span className="s13 muted">{t("Used to mark a dose on time or late")}</span></div>
        <div className="grid2">
          {timeField("amTime", "Morning", "Usual morning dose")}
          {timeField("pmTime", "Evening / night", "Usual evening / night dose")}
        </div>
        {timeField("noonTime", "Noon (on days you have it)", "Usual noon dose")}
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Counts as late after")}</span>
          <SelectButton label="Counts as late after" placeholder="" value={t("{n} minutes", { n: s.lateMin })} onClick={() => openSheet({
            type: "list", title: t("Counts as late after"), value: s.lateMin,
            options: [30, 45, 60, 90, 120].map((v) => ({ value: v, label: v === 120 ? t("2 hours") : t("{n} minutes", { n: v }) })),
            onPick: (v) => updateSettings({ lateMin: Number(v) }),
          })} />
        </div>
        <div className="col" style={{ gap: 8 }}>
          <span className="lab">{t("Pills before or after meals")}</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {MEAL_PILLS.map(([k, label]) => (
              <Chip key={k} check pressed={s.mealPills[k]} onClick={() => updateSettings({ mealPills: { ...s.mealPills, [k]: !s.mealPills[k] } })}>{t(label)}</Chip>
            ))}
          </div>
          <span className="small muted">{t("Pick the ones you take. Each shows as a tap button next to your meals.")}</span>
        </div>
        <p className="small muted">{t("For reminders, set alarms in your phone's clock app.")}</p>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>{t("Water")}</h2>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("One tap adds")}</span>
          <SelectButton label="One tap adds" placeholder="" value={`${s.glassMl} ml`} onClick={() => openSheet({
            type: "list", title: t("One tap adds"), value: s.glassMl,
            options: [[200, "200 ml (small cup)"], [250, "250 ml (a glass or coffee cup)"], [330, "330 ml (can)"], [500, "500 ml (bottle)"]].map(([v, l]) => ({ value: v, label: String(l) })),
            onPick: (v) => updateSettings({ glassMl: Number(v) }),
          })} />
          <span className="small muted">{t("A coffee-cup size glass is about 250 ml.")}</span>
        </div>
      </section>
    </>
  );
}

/** Language of the screens. Data (Excel row, CSV, statuses) always stays in English. */
function LanguagePicker() {
  const { data, updateSettings } = useMojo();
  return (
    <div className="col" style={{ gap: 6 }}>
      <span className="lab">{t("Language")}</span>
      <div className="seg">
        {LANGS.map(([v, l]) => <button key={v} aria-pressed={(data.settings.lang ?? "en") === v} onClick={() => updateSettings({ lang: v })}>{l}</button>)}
      </div>
      <span className="small muted">{t("Only the screens change. Your Excel row and backups stay in English.")}</span>
    </div>
  );
}

export function SetupPage() {
  const { updateSettings } = useMojo();
  return (
    <>
      <section className="card pad col"><LanguagePicker /></section>
      <h1 style={{ marginTop: 8 }}>{t("Welcome to Mojo")}</h1>
      <p className="muted">{t("A few quick settings, then you're ready. You can change them later in Settings.")}</p>
      <YouSettings showWelcomeToggle={false} />
      <CoreSettings />
      <button className="btn primary block" style={{ minHeight: 54 }} onClick={() => { updateSettings({ setupDone: true }); window.location.hash = "today"; }}>{t("Start using Mojo")}</button>
    </>
  );
}

export function SettingsPage() {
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
    <>
      <PageHeader title={t("Settings")} />
      <YouSettings />
      <CoreSettings />
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>{t("Look and Excel")}</h2>
        <LanguagePicker />
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Dark mode")}</span>
          <div className="seg">
            {([["auto", "After 21:00"], ["light", "Always light"], ["dark", "Always dark"]] as [ThemeChoice, string][]).map(([v, l]) => (
              <button key={v} aria-pressed={s.theme === v} onClick={() => updateSettings({ theme: v })}>{t(l)}</button>
            ))}
          </div>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Your Excel writes decimals as")}</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
            {([[".", "7.5 (point)"], [",", "7,5 (comma)"]] as const).map(([v, l]) => (
              <button key={v} aria-pressed={decimalSep(s) === v} onClick={() => updateSettings({ decimal: v })}>{t(l)}</button>
            ))}
          </div>
          <span className="small muted">{t("If sleep hours or water show as text or dates in Excel, switch this.")}</span>
        </div>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>{t("How days are counted")}</h2>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Ask about days I missed")}</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
            {([[3, "3 days"], [7, "7 days"], [14, "14 days"], [0, "Off"]] as const).map(([v, l]) => (
              <button key={v} aria-pressed={(s.gapDays ?? 7) === v} onClick={() => updateSettings({ gapDays: v })}>{t(l)}</button>
            ))}
          </div>
          <span className="small muted">{t("Today asks you to fill in days with nothing logged in this window. They're tagged [recalled].")}</span>
        </div>
        <p className="s13 muted">{t("A night belongs to the day you wake up. Tapping \"Went to bed\" at 23:40 on Friday puts it on Saturday's row, the same way as in Excel.")}</p>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <div className="col"><h2>{t("Backup")}</h2><span className="s13 muted">{t("{n} days stored · last backup: {date}", { n: count, date: data.lastBackup ? fmtDate(data.lastBackup, { day: "numeric", month: "long" }) : t("never") })}</span></div>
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
      </section>
      <SignsSettings />
      <LockSettings />
      <Snapshots />
      <p className="small muted">{t("Mojo keeps everything on this phone. Nothing is sent anywhere unless you share it. Every feature is free.")}</p>
    </>
  );
}

/** The automatic daily copies kept on this phone, with a way to put one back. */
function Snapshots() {
  const { openSheet, replaceAll } = useMojo();
  const [list, setList] = useState<SnapshotInfo[] | null>(null);
  useEffect(() => { listSnapshots().then(setList); }, []);
  const restore = (sn: SnapshotInfo) => openSheet({
    type: "confirm", title: t("Go back to {date}?", { date: fmtDate(sn.day, { day: "numeric", month: "long" }) }), confirmLabel: t("Restore this copy"),
    text: t("Mojo is replaced with the copy from that day: {d} days, {p} prescriptions, {w} weights. Anything added since then is lost, so save a CSV backup first if unsure.", { d: sn.days, p: sn.prescriptions, w: sn.weights }),
    onConfirm: async () => {
      const d = await readSnapshot(sn.day);
      if (!d) return openSheet({ type: "msg", title: t("Not restored"), text: t("That copy couldn't be read.") });
      replaceAll(d);
      openSheet({ type: "msg", title: t("Restored"), text: t("Mojo is back to {date}.", { date: fmtDate(sn.day, { day: "numeric", month: "long" }) }) });
    },
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>{t("Automatic copies")}</h2><span className="s13 muted">{t("Mojo saves a copy of everything on this phone each day and keeps the last {n} days. Useful after a wrong edit. If the phone is lost they're lost too, so keep the Drive backup.", { n: KEEP_DAYS })}</span></div>
      {list == null ? <span className="small muted">{t("Loading…")}</span> : list.length === 0 ? <span className="small muted">{t("No copies yet: the first one is made as you use Mojo.")}</span> : (
        <div className="list">
          {list.map((sn) => (
            <button key={sn.day} className="hist" onClick={() => restore(sn)}>
              <span style={{ fontWeight: 600 }}>{sn.day === today() ? t("Today") : fmtDate(sn.day, { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="small muted" style={{ gridColumn: "1 / span 2" }}>{t("{d} days · {p} prescriptions · {w} weights · tap to restore", { d: sn.days, p: sn.prescriptions, w: sn.weights })}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
