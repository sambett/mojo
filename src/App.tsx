import { useEffect, useState } from "react";
import { ChartsPage } from "./features/charts/ChartsPage";
import { HistoryPage } from "./features/history/HistoryPage";
import { SendPage } from "./features/send/SendPage";
import { SettingsPage, SetupPage } from "./features/settings/SettingsPage";
import { TodayPage } from "./features/today/TodayPage";
import { MedicationsPage } from "./features/medications/MedicationsPage";
import { WeightPage } from "./features/weight/WeightPage";
import { useMojo } from "./state/store";
import { applyTheme, isDark } from "./theme/theme";
import { Drawer, QuickBar, ToastBar } from "./ui/chrome";
import { SheetHost } from "./ui/sheets";

export function App() {
  const { data, route } = useMojo();
  // Re-check the clock when the app comes back to the foreground (dark mode after 21:00, "today" changes).
  const [, setTick] = useState(0);
  useEffect(() => {
    const onVis = () => !document.hidden && setTick((t) => t + 1);
    document.addEventListener("visibilitychange", onVis);
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(id); };
  }, []);
  applyTheme(isDark(data.settings.theme));

  if (!data.settings.setupDone) {
    return (<><div className="wrap"><SetupPage /></div><SheetHost /></>);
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
