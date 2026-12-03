/** App-level chrome: menu drawer, quick-tap bar, toast with Undo. */
import { Avatar } from "./Avatar";
import { moColor } from "../theme/palette";
import { periodOf } from "../domain/greeting";
import { diffDays, fmtDate, today } from "../domain/dates";
import { useMojo } from "../state/store";
import type { Route } from "../state/store";
import { Icon } from "./Icons";
import { useActions } from "../features/today/useActions";
import { t } from "../i18n";

const NAV: [Route, string, () => JSX.Element][] = [
  ["today", "Today", Icon.sun],
  ["charts", "Charts", Icon.chart],
  ["history", "History", Icon.list],
  ["meds", "Medications", Icon.pill],
  ["weight", "Weight", Icon.scale],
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
          {NAV.map(([r, label, Ic]) => (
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

export function QuickBar() {
  const a = useActions();
  const { openSheet } = useMojo();
  return (
    <nav className="quick" aria-label={t("Quick add")}>
      <button onClick={() => a.bump("glasses", 1)}><Icon.water />{t("Water +")}</button>
      <button onClick={() => a.bump("pees", 1)}><Icon.drop />{t("Pee +")}</button>
      <button onClick={() => a.bump("coffee", 1)}><Icon.cup />{t("Coffee +")}</button>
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
