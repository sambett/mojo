import { useEffect, useState } from "react";
import { ChartsPage } from "./features/charts/ChartsPage";
import { HistoryPage } from "./features/history/HistoryPage";
import { SendPage } from "./features/send/SendPage";
import { SettingsPage, SetupPage } from "./features/settings/SettingsPage";
import { TodayPage } from "./features/today/TodayPage";
import { MedicationsPage } from "./features/medications/MedicationsPage";
import { WeightPage } from "./features/weight/WeightPage";
import { WelcomePage } from "./features/welcome/WelcomePage";
import { shouldWelcome } from "./domain/greeting";
import { useMojo } from "./state/store";
import { applyTheme, isDark } from "./theme/theme";
import { Drawer, QuickBar, ToastBar } from "./ui/chrome";
import { SheetHost } from "./ui/sheets";

const WELCOME_KEY = "mojo.welcomeShown";
function welcomeDue(): boolean {
  let last: number | null = null;
  try { last = Number(localStorage.getItem(WELCOME_KEY)) || null; } catch { /* no storage: show it */ }
  return shouldWelcome(last, new Date());
}
function markWelcome() { try { localStorage.setItem(WELCOME_KEY, String(Date.now())); } catch { /* fine */ } }

export function App() {
  const { data, route } = useMojo();
  const wantsWelcome = data.settings.setupDone && data.settings.welcome !== false;
  const [welcome, setWelcome] = useState(() => wantsWelcome && welcomeDue());
  // Re-check the clock when the app comes back to the foreground (dark mode after 21:00, "today" changes).
  const [, setTick] = useState(0);
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { markWelcome(); return; } // "away" counts from when you leave
      setTick((t) => t + 1);
      if (wantsWelcome && welcomeDue()) setWelcome(true);
    };
    document.addEventListener("visibilitychange", onVis);
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(id); };
  }, [wantsWelcome]);
  useEffect(() => { if (welcome) markWelcome(); }, [welcome]);
  applyTheme(isDark(data.settings.theme));

  if (!data.settings.setupDone) {
    return (<><div className="wrap"><SetupPage /></div><SheetHost /></>);
  }
  if (welcome) {
    return (<><WelcomePage onDone={() => { setWelcome(false); window.location.hash = "today"; window.scrollTo(0, 0); }} /><SheetHost /></>);
  }
  const Page = { today: TodayPage, send: SendPage, history: HistoryPage, charts: ChartsPage, meds: MedicationsPage, weight: WeightPage, settings: SettingsPage }[route];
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
