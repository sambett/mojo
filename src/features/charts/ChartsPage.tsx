/** Charts: one card per thing you track. Cards follow Settings › What Mojo is for / What to track. */
import { useState } from "react";
import { today } from "../../domain/dates";
import { isOn } from "../../domain/profile";
import type { ChartKind } from "../../domain/series";
import { lastDates } from "../../domain/stats";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { AnxietyChart } from "./cards/AnxietyChart";
import { DosesChart } from "./cards/DosesChart";
import { MoodChart } from "./cards/MoodChart";
import { SleepChart } from "./cards/SleepChart";
import { SleepWindow } from "./cards/SleepWindow";
import { Tile } from "./cards/Tile";
import { WaterPee } from "./cards/WaterPee";
import { ChartViewer } from "./ChartViewer";
import { t } from "../../i18n";

const PERIODS = [7, 14, 30];

export function ChartsPage() {
  const { data } = useMojo();
  const [n, setN] = useState(14);
  const [view, setView] = useState<ChartKind | null>(null);
  if (view) return <ChartViewer kind={view} onClose={() => setView(null)} />;
  const s = data.settings, days = data.days;
  const end = today();
  const dates = lastDates(end, n);
  const week = lastDates(end, 7);
  const has = dates.some((d) => days[d]);
  const tiles = [
    isOn(s, "coffee") && <Tile key="coffee" title={t("Coffee")} unit=" cups" max={6} vals={week.map((d) => days[d]?.coffee ?? null)} onOpen={() => setView("coffee")} />,
    isOn(s, "screen") && <Tile key="screen" title={t("Screen time")} unit=" h" max={10} vals={week.map((d) => days[d]?.screen ?? null)} onOpen={() => setView("screen")} />,
  ].filter(Boolean);
  return (
    <>
      <PageHeader title={t("Charts")} />
      <p className="s13 muted">{t("Everything here comes from what you log in Mojo on this phone.")}</p>
      <div className="seg" role="group" aria-label={t("Period")}>
        {PERIODS.map((p) => <button key={p} aria-pressed={p === n} onClick={() => setN(p)}>{t("{n} days", { n: p })}</button>)}
      </div>
      {!has ? <div className="empty">{t("No days logged in this period yet. Charts appear as you log.")}</div> : (
        <>
          {isOn(s, "mood") && <MoodChart dates={dates} days={days} onOpen={() => setView("mood")} />}
          {isOn(s, "anxiety") && <AnxietyChart dates={dates} days={days} />}
          <SleepChart dates={dates} days={days} end={end} onOpen={() => setView("sleep")} />
          <SleepWindow days={days} end={end} onOpen={() => setView("window")} />
          {isOn(s, "fluids") && <WaterPee days={days} end={end} onOpen={setView} />}
          <DosesChart days={days} end={end} onOpen={() => setView("doses")} />
          {tiles.length > 0 && <div className={tiles.length > 1 ? "grid2" : "col"}>{tiles}</div>}
          <p className="small muted">{t("These charts are for you to notice patterns, not to judge a day. Share anything that worries you with your psychiatrist.")}</p>
        </>
      )}
    </>
  );
}
