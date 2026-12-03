import { useEffect, useRef, useState } from "react";
import { ChartsPage } from "./features/charts/ChartsPage";
import { HistoryPage } from "./features/history/HistoryPage";
import { SendPage } from "./features/send/SendPage";
import { SettingsPage, SetupPage } from "./features/settings/SettingsPage";
import { TodayPage } from "./features/today/TodayPage";
import { MedicationsPage } from "./features/medications/MedicationsPage";
import { WeightPage } from "./features/weight/WeightPage";
import { ScalesPage } from "./features/scales/ScalesPage";
import { TimelinePage } from "./features/timeline/TimelinePage";
import { WelcomePage } from "./features/welcome/WelcomePage";
import { welcomeOnResume } from "./domain/greeting";
import { useMojo } from "./state/store";
import { applyTheme, isDark } from "./theme/theme";
import { Drawer, QuickBar, ToastBar } from "./ui/chrome";
import { SheetHost } from "./ui/sheets";

export function App() {
  const { data, route } = useMojo();
  const wantsWelcome = data.settings.setupDone && data.settings.welcome !== false;
  // "fresh" = Mojo was just opened: after the welcome, go to Today. "resume" = back from the background: return to the same page.
  const [welcome, setWelcome] = useState<null | "fresh" | "resume">(() => (wantsWelcome ? "fresh" : null));
  const hiddenAt = useRef<number | null>(null);
  // Re-check the clock when the app comes back to the foreground (dark mode after 21:00, "today" changes).
  const [, setTick] = useState(0);
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { hiddenAt.current = Date.now(); return; }
      setTick((t) => t + 1);
      if (wantsWelcome && hiddenAt.current != null && welcomeOnResume(Date.now() - hiddenAt.current)) setWelcome((w) => w ?? "resume");
      hiddenAt.current = null;
    };
    document.addEventListener("visibilitychange", onVis);
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(id); };
  }, [wantsWelcome]);
  applyTheme(isDark(data.settings.theme));

  if (!data.settings.setupDone) {
    return (<><div className="wrap"><SetupPage /></div><SheetHost /></>);
  }
  if (welcome) {
    return (<><WelcomePage onDone={() => { if (welcome === "fresh") window.location.hash = "today"; setWelcome(null); window.scrollTo(0, 0); }} /><SheetHost /></>);
  }
  const Page = { today: TodayPage, timeline: TimelinePage, scales: ScalesPage, send: SendPage, history: HistoryPage, charts: ChartsPage, meds: MedicationsPage, weight: WeightPage, settings: SettingsPage }[route];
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
