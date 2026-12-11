/** App-level chrome: menu drawer, quick-tap bar, toast with Undo. */
import { Avatar } from "./Avatar";
import { moColor } from "../theme/palette";
import { periodOf } from "../domain/greeting";
import { diffDays, fmtDate, today } from "../domain/dates";
import { useMojo } from "../state/store";
import type { Route } from "../state/store";
import { Icon } from "./Icons";
import { useActions } from "../features/today/useActions";
import { openPanicForm } from "../features/anxiety/panicNav";
import { t } from "../i18n";
import { isOn } from "../domain/profile";
import type { TrackerId } from "../domain/profile";

/** Menu entries; the ones tied to a tracker only show when that tracker is on (see domain/profile.ts). */
const NAV: [Route, string, () => JSX.Element, TrackerId?][] = [
  ["today", "Today", Icon.sun],
  ["mood", "Mood", Icon.heart, "mood"],
  ["anxiety", "Anxiety", Icon.wave, "anxiety"],
  ["charts", "Charts", Icon.chart],
  ["visit", "Appointment view", Icon.cal],
  ["history", "History", Icon.list],
  ["meds", "Medications", Icon.pill],
  ["weight", "Weight", Icon.scale, "weight"],
  ["labs", "Blood tests", Icon.drop, "labs"],
  ["scales", "Weekly check", Icon.clipboard],
  ["send", "Send today's row", Icon.send],
  ["settings", "Settings", Icon.gear],
];

export function Drawer() {
  const { drawer, setDrawer, route, data } = useMojo();
  if (!drawer) return null;
  const stale = Object.keys(data.days).length > 0 && (!data.lastBackup || diffDays(data.lastBackup, today()) > 7);
  return (
    <>
      <div className="scrim" onClick={() => setDrawer(false)} />
      <nav className="drawer" aria-label={t("Main menu")}>
        <div className="between" style={{ padding: "0 6px" }}>
          <div className="row" style={{ gap: 10 }}>
            <Avatar color={moColor(data.settings)} look={data.settings.avatarStyle} period={periodOf(new Date())} size={44} />
            <div className="col"><span style={{ font: "500 24px Fraunces, Georgia, serif" }}>{t("Mojo")}</span><span className="small muted">{data.settings.name ? t("Hey {name}", { name: data.settings.name }) : t("Your daily rhythm")}</span></div>
          </div>
          <button className="iconbtn" onClick={() => setDrawer(false)} aria-label={t("Close menu")}><Icon.x /></button>
        </div>
        <div className="col" style={{ gap: 4 }}>
          {NAV.filter(([, , , tr]) => !tr || isOn(data.settings, tr)).map(([r, label, Ic]) => (
            <a key={r} href={"#" + r} aria-current={route === r ? "page" : undefined}><Ic />{t(label)}</a>
          ))}
        </div>
        <div className="card pad col" style={{ marginTop: "auto", gap: 6 }}>
          <strong className="s13">{data.lastBackup ? t("Last backup {date}", { date: fmtDate(data.lastBackup, { day: "numeric", month: "short" }) }) : t("No backup yet")}</strong>
          <span className="small muted">{t("Your entries live on this phone only.")}{stale ? " " + t("Time for a backup.") : ""}</span>
          <a href="#settings" style={{ minHeight: 32, padding: 0, color: "var(--link)", fontWeight: 600, fontSize: 13 }}>{t("Back up now")}</a>
        </div>
      </nav>
    </>
  );
}

/** Bottom quick-tap bar. Buttons follow the trackers that are on; Note is always there. */
export function QuickBar() {
  const a = useActions();
  const { openSheet, data } = useMojo();
  const s = data.settings;
  const buttons: [string, () => JSX.Element, () => void][] = [
    ...(isOn(s, "fluids") ? [["Water +", Icon.water, () => a.bump("glasses", 1)], ["Pee +", Icon.drop, () => a.bump("pees", 1)]] as [string, () => JSX.Element, () => void][] : []),
    ...(isOn(s, "coffee") ? [["Coffee +", Icon.cup, () => a.bump("coffee", 1)]] as [string, () => JSX.Element, () => void][] : []),
    ...(isOn(s, "anxiety") ? [["Panic", Icon.wave, () => openPanicForm()]] as [string, () => JSX.Element, () => void][] : []),
  ];
  return (
    <nav className="quick" aria-label={t("Quick add")} style={{ gridTemplateColumns: `repeat(${buttons.length + 1},minmax(0,1fr))` }}>
      {buttons.map(([label, Ic, run]) => <button key={label} onClick={run}><Ic />{t(label)}</button>)}
      <button className="plain" onClick={() => openSheet({ type: "note" })}><Icon.pen />{t("Note")}</button>
    </nav>
  );
}

export function ToastBar() {
  const { toast, undo } = useMojo();
  if (!toast) return null;
  return (
    <div className="toast" role="status"><span>{toast.text}</span><button onClick={undo}>{t("Undo")}</button></div>
  );
}
