import { useEffect, useRef, useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { readBackup } from "../../domain/backup";
import { decimalSep } from "../../domain/excel";
import { useBackup } from "../backup/useBackup";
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

/** Your name and Mo's colour, for the welcome screen. */
function YouSettings({ showWelcomeToggle = true }: { showWelcomeToggle?: boolean }) {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const period = periodOf(new Date());
  return (
    <section className="card pad col" style={{ gap: 14 }}>
      <div className="col"><h2>You</h2><span className="s13 muted">For the welcome screen when you open Mojo</span></div>
      <div className="col" style={{ gap: 6 }}>
        <label className="lab" htmlFor="yourName">What should Mojo call you?</label>
        <input id="yourName" type="text" value={s.name} maxLength={30} placeholder="Your name" onChange={(e) => updateSettings({ name: e.target.value })} />
      </div>
      <div className="mo-preview"><Avatar color={s.avatar} look={s.avatarStyle} period={period} size={110} animate /></div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">Mo's style</span>
        <div className="pick-row">
          {AVATAR_STYLES.map(([k, label]) => (
            <button key={k} className="avatar-pick" aria-pressed={s.avatarStyle === k} onClick={() => updateSettings({ avatarStyle: k })} aria-label={label}>
              <Avatar color={s.avatar} look={k} period={period === "night" ? "afternoon" : period} size={46} />
              <span className="small">{label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">Mo's colour</span>
        <div className="pick-row">
          {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((c) => (
            <button key={c} className="avatar-pick" aria-pressed={s.avatar === c} onClick={() => updateSettings({ avatar: c })} aria-label={AVATAR_COLORS[c].label}>
              <span className="swatch" style={{ background: `radial-gradient(circle at 35% 30%, ${AVATAR_COLORS[c].light}, ${AVATAR_COLORS[c].body} 50%, ${AVATAR_COLORS[c].shade})` }} />
              <span className="small">{AVATAR_COLORS[c].label}</span>
            </button>
          ))}
        </div>
      </div>
      {showWelcomeToggle && (
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">Welcome screen</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
            {([[true, "Show"], [false, "Skip, open Today"]] as const).map(([v, l]) => (
              <button key={l} aria-pressed={(s.welcome !== false) === v} onClick={() => updateSettings({ welcome: v })}>{l}</button>
            ))}
          </div>
          <span className="small muted">Shows every time you open Mojo, and when you come back after a minute away.</span>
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
      <span className="lab">{label}</span>
      <SelectButton label={`${label} dose time, now ${s[k]}`} placeholder="" value={<span className="num" style={{ fontWeight: 600, fontSize: 17 }}>{s[k]}</span>} icon={<Icon.clock />} onClick={() => time(k, title)} />
    </div>
  );
  return (
    <>
      <section className="card pad col" style={{ gap: 14 }}>
        <div className="col"><h2>Usual dose times</h2><span className="s13 muted">Used to mark a dose on time or late</span></div>
        <div className="grid2">
          {timeField("amTime", "Morning", "Usual morning dose")}
          {timeField("pmTime", "Evening / night", "Usual evening / night dose")}
        </div>
        {timeField("noonTime", "Noon (on days you have it)", "Usual noon dose")}
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">Counts as late after</span>
          <SelectButton label="Counts as late after" placeholder="" value={`${s.lateMin} minutes`} onClick={() => openSheet({
            type: "list", title: "Counts as late after", value: s.lateMin,
            options: [30, 45, 60, 90, 120].map((v) => ({ value: v, label: v === 120 ? "2 hours" : `${v} minutes` })),
            onPick: (v) => updateSettings({ lateMin: Number(v) }),
          })} />
        </div>
        <div className="col" style={{ gap: 8 }}>
          <span className="lab">Pills before or after meals</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {MEAL_PILLS.map(([k, label]) => (
              <Chip key={k} check pressed={s.mealPills[k]} onClick={() => updateSettings({ mealPills: { ...s.mealPills, [k]: !s.mealPills[k] } })}>{label}</Chip>
            ))}
          </div>
          <span className="small muted">Pick the ones you take. Each shows as a tap button next to your meals.</span>
        </div>
        <p className="small muted">For reminders, set alarms in your phone's clock app.</p>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>Water</h2>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">One tap adds</span>
          <SelectButton label="One tap adds" placeholder="" value={`${s.glassMl} ml`} onClick={() => openSheet({
            type: "list", title: "One tap adds", value: s.glassMl,
            options: [[200, "200 ml (small cup)"], [250, "250 ml (a glass or coffee cup)"], [330, "330 ml (can)"], [500, "500 ml (bottle)"]].map(([v, l]) => ({ value: v, label: String(l) })),
            onPick: (v) => updateSettings({ glassMl: Number(v) }),
          })} />
          <span className="small muted">A coffee-cup size glass is about 250 ml.</span>
        </div>
      </section>
    </>
  );
}

export function SetupPage() {
  const { updateSettings } = useMojo();
  return (
    <>
      <h1 style={{ marginTop: 8 }}>Welcome to Mojo</h1>
      <p className="muted">A few quick settings, then you're ready. You can change them later in Settings.</p>
      <YouSettings showWelcomeToggle={false} />
      <CoreSettings />
      <button className="btn primary block" style={{ minHeight: 54 }} onClick={() => { updateSettings({ setupDone: true }); window.location.hash = "today"; }}>Start using Mojo</button>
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
      openSheet({ type: "msg", title: n ? "Restored" : "Nothing restored", text: n ? `${Object.keys(res.days).length} days, ${res.prescriptions.length} prescriptions, ${res.weights.length} weights and ${res.scales.length} questionnaires are back in Mojo. Charts are filled in again.` : "That file doesn't look like a Mojo backup." });
    };
    fr.readAsText(f);
  };

  return (
    <>
      <PageHeader title="Settings" />
      <YouSettings />
      <CoreSettings />
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>Look and Excel</h2>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">Dark mode</span>
          <div className="seg">
            {([["auto", "After 21:00"], ["light", "Always light"], ["dark", "Always dark"]] as [ThemeChoice, string][]).map(([v, l]) => (
              <button key={v} aria-pressed={s.theme === v} onClick={() => updateSettings({ theme: v })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">Your Excel writes decimals as</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
            {([[".", "7.5 (point)"], [",", "7,5 (comma)"]] as const).map(([v, l]) => (
              <button key={v} aria-pressed={decimalSep(s) === v} onClick={() => updateSettings({ decimal: v })}>{l}</button>
            ))}
          </div>
          <span className="small muted">If sleep hours or water show as text or dates in Excel, switch this.</span>
        </div>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <h2>How days are counted</h2>
        <p className="s13 muted">A night belongs to the day you wake up. Tapping "Went to bed" at 23:40 on Friday puts it on Saturday's row, the same way as in Excel.</p>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <div className="col"><h2>Backup</h2><span className="s13 muted">{count} days stored · last backup: {data.lastBackup ? fmtDate(data.lastBackup, { day: "numeric", month: "long" }) : "never"}</span></div>
        <div className="grid2">
          <button className="btn primary" onClick={() => openSheet({
            type: "list", title: "Save backup to", sub: "One file with every day logged so far. Keep the newest one.", value: "drive", confirmLabel: "Save",
            options: [
              { value: "drive", label: "Google Drive", hint: "Recommended: opens the share menu, pick Drive." },
              { value: "phone", label: "This phone (Downloads)", hint: "Quick, but lost if the phone is reset or lost." },
              { value: "both", label: "Both", hint: "Saves to Downloads, then opens the share menu for Drive." },
            ],
            onPick: (v) => saveBackup(String(v)),
          })}>Save backup (CSV)</button>
          <button className="btn" onClick={() => openSheet({
            type: "list", title: "Restore from", sub: "Your days come back into Mojo, and Charts fill in again. Days in the file replace the same days here.", value: "drive", confirmLabel: "Choose file",
            options: [
              { value: "drive", label: "Google Drive", hint: "In the file picker, open Drive from the side menu." },
              { value: "phone", label: "This phone (Downloads)", hint: "Pick a backup saved in Downloads." },
            ],
            onPick: () => fileRef.current?.click(),
          })}>Restore from CSV</button>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">Remind me to back up to Drive</span>
          <div className="seg">
            {([[3, "Every 3 days"], [7, "Weekly"], [14, "Every 2 weeks"]] as const).map(([v, l]) => (
              <button key={v} aria-pressed={(s.backupEvery || 7) === v} onClick={() => updateSettings({ backupEvery: v })}>{l}</button>
            ))}
          </div>
          <span className="small muted">The reminder shows on Today, and before your appointment: one tap opens the share menu, pick Drive.</span>
        </div>
        <p className="small muted">Each backup is one complete CSV file with every day so far, one row per day, in the same Excel columns as before. Prescriptions, weights, side effects and questionnaires are extra rows at the bottom. Keep the newest one. It opens in Excel.</p>
        <input ref={fileRef} id="restoreFile" type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      </section>
      <Snapshots />
      <p className="small muted">Mojo keeps everything on this phone. Nothing is sent anywhere unless you share it. Every feature is free.</p>
    </>
  );
}

/** The automatic daily copies kept on this phone, with a way to put one back. */
function Snapshots() {
  const { openSheet, replaceAll } = useMojo();
  const [list, setList] = useState<SnapshotInfo[] | null>(null);
  useEffect(() => { listSnapshots().then(setList); }, []);
  const restore = (sn: SnapshotInfo) => openSheet({
    type: "confirm", title: `Go back to ${fmtDate(sn.day, { day: "numeric", month: "long" })}?`, confirmLabel: "Restore this copy",
    text: `Mojo is replaced with the copy from that day: ${sn.days} days, ${sn.prescriptions} prescriptions, ${sn.weights} weights. Anything added since then is lost, so save a CSV backup first if unsure.`,
    onConfirm: async () => {
      const d = await readSnapshot(sn.day);
      if (!d) return openSheet({ type: "msg", title: "Not restored", text: "That copy couldn't be read." });
      replaceAll(d);
      openSheet({ type: "msg", title: "Restored", text: `Mojo is back to ${fmtDate(sn.day, { day: "numeric", month: "long" })}.` });
    },
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>Automatic copies</h2><span className="s13 muted">Mojo saves a copy of everything on this phone each day and keeps the last {KEEP_DAYS} days. Useful after a wrong edit. If the phone is lost they're lost too, so keep the Drive backup.</span></div>
      {list == null ? <span className="small muted">Loading…</span> : list.length === 0 ? <span className="small muted">No copies yet: the first one is made as you use Mojo.</span> : (
        <div className="list">
          {list.map((sn) => (
            <button key={sn.day} className="hist" onClick={() => restore(sn)}>
              <span style={{ fontWeight: 600 }}>{sn.day === today() ? "Today" : fmtDate(sn.day, { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="small muted" style={{ gridColumn: "1 / span 2" }}>{sn.days} days · {sn.prescriptions} prescriptions · {sn.weights} weights · tap to restore</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
