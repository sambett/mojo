import { useEffect, useRef, useState } from "react";
import { ChartsPage } from "./features/charts/ChartsPage";
import { VisitPage } from "./features/visit/VisitPage";
import { HistoryPage } from "./features/history/HistoryPage";
import { SendPage } from "./features/send/SendPage";
import { SettingsPage, SetupPage } from "./features/settings/SettingsPage";
import { TodayPage } from "./features/today/TodayPage";
import { MedicationsPage } from "./features/medications/MedicationsPage";
import { WeightPage } from "./features/weight/WeightPage";
import { LabsPage } from "./features/labs/LabsPage";
import { ScalesPage } from "./features/scales/ScalesPage";
import { MoodPage } from "./features/mood/MoodPage";
import { AnxietyPage } from "./features/anxiety/AnxietyPage";
import { WelcomePage } from "./features/welcome/WelcomePage";
import { welcomeOnResume } from "./domain/greeting";
import { useMojo } from "./state/store";
import { applyTheme, isDark } from "./theme/theme";
import { Drawer, QuickBar, ToastBar } from "./ui/chrome";
import { SheetHost } from "./ui/sheets";
import { LockScreen } from "./features/lock/LockScreen";
import { readLock } from "./platform/lock";
import { START_ACTION, useShortcut } from "./features/shortcuts";
import { locale, setLang } from "./i18n";
import { setDateLocale } from "./domain/dates";
import { moColor } from "./theme/palette";
import { useHaptics } from "./ui/haptics";

export function App() {
  const { data, route } = useMojo();
  setLang(data.settings.lang);
  setDateLocale(locale());
  const wantsWelcome = data.settings.setupDone && data.settings.welcome !== false;
  // "fresh" = Mojo was just opened: after the welcome, go to Today. "resume" = back from the background: return to the same page.
  // A home-screen shortcut skips the welcome and goes straight to the action.
  const [welcome, setWelcome] = useState<null | "fresh" | "resume">(() => (wantsWelcome && !START_ACTION ? "fresh" : null));
  const [locked, setLocked] = useState(() => !!readLock());
  useShortcut(data.settings.setupDone && !locked);
  useHaptics(data.settings.haptics !== false);
  const hiddenAt = useRef<number | null>(null);
  // Re-check the clock when the app comes back to the foreground (dark mode after 21:00, "today" changes).
  const [, setTick] = useState(0);
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { hiddenAt.current = Date.now(); return; }
      setTick((t) => t + 1);
      const lk = readLock();
      if (lk && hiddenAt.current != null && Date.now() - hiddenAt.current >= lk.afterMin * 60_000) setLocked(true);
      if (wantsWelcome && hiddenAt.current != null && welcomeOnResume(Date.now() - hiddenAt.current)) setWelcome((w) => w ?? "resume");
      hiddenAt.current = null;
    };
    document.addEventListener("visibilitychange", onVis);
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(id); };
  }, [wantsWelcome]);
  applyTheme(isDark(data.settings.theme), moColor(data.settings));

  const lock = locked ? readLock() : null;
  if (lock) return (<><LockScreen config={lock} onUnlock={() => setLocked(false)} /><SheetHost /></>);
  if (!data.settings.setupDone) {
    return (<><div className="wrap"><SetupPage /></div><SheetHost /></>);
  }
  if (welcome) {
    return (<><WelcomePage onDone={() => { if (welcome === "fresh") window.location.hash = "today"; setWelcome(null); window.scrollTo(0, 0); }} /><SheetHost /></>);
  }
  const Page = { today: TodayPage, mood: MoodPage, anxiety: AnxietyPage, scales: ScalesPage, send: SendPage, history: HistoryPage, charts: ChartsPage, visit: VisitPage, meds: MedicationsPage, weight: WeightPage, labs: LabsPage, settings: SettingsPage }[route];
  return (
    <>
      <div className="wrap"><Page /></div>
      {route === "today" && <QuickBar />}
      <ToastBar />
      <Drawer />
      <SheetHost />
    </>
  );
}
