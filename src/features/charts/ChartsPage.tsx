/**
 * Charts: one card per thing you track, in the order a visit to the psychiatrist goes:
 * mood or anxiety first, then sleep, medicines and daily habits. Cards follow Settings › What Mojo is for / What to track.
 */
import { useState } from "react";
import type { ReactNode } from "react";
import { today } from "../../domain/dates";
import { anxOn, isOn } from "../../domain/profile";
import type { TrackerId } from "../../domain/profile";
import type { ChartKind } from "../../domain/series";
import { lastDates } from "../../domain/stats";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { ActivityChart } from "./cards/ActivityChart";
import { AnxietyChart } from "./cards/AnxietyChart";
import { DosesChart } from "./cards/DosesChart";
import { EnergyChart } from "./cards/EnergyChart";
import { MealsChart } from "./cards/MealsChart";
import { LifeChart } from "./cards/LifeChart";
import { SummaryWave } from "./cards/SummaryWave";
import { Heatmap } from "./cards/Heatmap";
import { PrnChart } from "./cards/PrnChart";
import { ExposureChart } from "./cards/ExposureChart";
import { RhythmChart } from "./cards/RhythmChart";
import { LabsCard } from "./cards/LabsCard";
import { ACTIVATION, LITHIUM_CHECKS } from "../../domain/bipolar";
import { BODY_SYMPTOMS } from "../../domain/anxiety";
import { PanicCard } from "./cards/PanicCard";
import { SignsChart } from "./cards/SignsChart";
import { SleepChart } from "./cards/SleepChart";
import { SleepWindow } from "./cards/SleepWindow";
import { StressChart } from "./cards/StressChart";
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
  const on = (id: TrackerId) => isOn(s, id);
  const end = today();
  const dates = lastDates(end, n);
  const week = lastDates(end, 7);
  const logged = (f: (d: string) => unknown) => dates.some(f);
  const has = logged((d) => days[d]);
  const showAnxiety = on("anxiety") || logged((d) => days[d]?.anx != null || days[d]?.anxChecks != null);
  const sum = (xs?: number[]) => (xs?.length ? xs.reduce((a, b) => a + b, 0) : null);

  const tiles = ([
    [on("coffee"), <Tile key="coffee" title={t("Coffee")} unit=" cups" max={6} vals={week.map((d) => days[d]?.coffee ?? null)} onOpen={() => setView("coffee")} />],
    [on("screen"), <Tile key="screen" title={t("Screen time")} unit=" h" max={10} vals={week.map((d) => days[d]?.screen ?? null)} onOpen={() => setView("screen")} />],
    [on("naps"), <Tile key="naps" title={t("Naps")} unit=" min" max={120} fmt={(v) => `${Math.round(v)} min`} vals={week.map((d) => (days[d] ? sum(days[d].naps) ?? 0 : null))} />],
  ] as [boolean, ReactNode][]).filter(([ok]) => ok).map(([, el]) => el);

  const any = (f: (d: string) => unknown) => dates.some((d) => days[d] && f(d));
  const tabs = ([on("mood") && "mood", showAnxiety && "anxiety", "sleep"] as const).filter(Boolean) as ("mood" | "anxiety" | "sleep")[];
  const cards: [boolean, ReactNode][] = [
    [true, <SummaryWave key="sum" dates={dates} days={days} tabs={tabs} end={end} />],
    [on("mood"), <LifeChart key="lc" dates={dates} days={days} onOpen={() => setView("mood")} />],
    [on("mood"), <EnergyChart key="energy" dates={dates} days={days} />],
    [on("mood") && any((d) => days[d].act), <Heatmap key="act" title={t("Sped up")} hint={t("Racing thoughts, talking, plans, restlessness, spending and risks, 0–3.")} dates={dates} days={days} items={ACTIVATION} pick={(r) => r?.act} color="var(--high)" />],
    [on("mood"), <SignsChart key="signs" days={days} end={end} />],
    [showAnxiety, <AnxietyChart key="anx" dates={dates} days={days} coffee={on("coffee")} prn={on("prn")} />],
    [anxOn(s, "panic") || any((d) => days[d].panics?.length), <PanicCard key="panic" dates={dates} days={days} />],
    [on("prn") && any((d) => days[d].prn?.length), <PrnChart key="prn" dates={dates} days={days} />],
    [on("anxiety"), <ExposureChart key="exp" dates={dates} days={days} />],
    [anxOn(s, "gad") && any((d) => days[d].body), <Heatmap key="body" title={t("Body symptoms")} dates={dates} days={days} items={BODY_SYMPTOMS} pick={(r) => r?.body} />],
    [true, <StressChart key="stress" days={days} end={end} wins={on("mood")} />],
    [true, <SleepChart key="sleep" dates={dates} days={days} end={end} onOpen={() => setView("sleep")} />],
    [true, <SleepWindow key="window" days={days} end={end} onOpen={() => setView("window")} />],
    [on("rhythm") && any((d) => days[d].anchors), <RhythmChart key="rhythm" dates={dates} days={days} />],
    [true, <DosesChart key="doses" days={days} end={end} onOpen={() => setView("doses")} />],
    [on("fluids") && any((d) => days[d].fx), <Heatmap key="fx" title={t("Body checks")} hint={t("Thirst, tremor, stomach, unsteady, 0–3 (lithium and other mood stabilisers).")} dates={dates} days={days} items={LITHIUM_CHECKS} pick={(r) => r?.fx} />],
    [on("fluids"), <WaterPee key="water" days={days} end={end} onOpen={setView} />],
    [on("labs") && (data.labs?.length ?? 0) > 0, <LabsCard key="labs" labs={data.labs ?? []} />],
    [on("meals"), <MealsChart key="meals" days={days} end={end} />],
    [on("walk") || on("daylight"), <ActivityChart key="act2" dates={dates} days={days} walk={on("walk")} daylight={on("daylight")} />],
  ];

  return (
    <>
      <PageHeader title={t("Charts")} />
      <p className="s13 muted">{t("Everything here comes from what you log in Mojo on this phone.")}</p>
      <div className="seg" role="group" aria-label={t("Period")}>
        {PERIODS.map((p) => <button key={p} aria-pressed={p === n} onClick={() => setN(p)}>{t("{n} days", { n: p })}</button>)}
      </div>
      {!has ? <div className="empty">{t("No days logged in this period yet. Charts appear as you log.")}</div> : (
        <>
          {cards.filter(([ok]) => ok).map(([, el]) => el)}
          {tiles.length > 0 && <div className={tiles.length > 1 ? "grid2" : "col"}>{tiles}</div>}
          <p className="small muted">{t("Your own records, shown as logged. Mojo doesn't interpret them: that's for you and your psychiatrist.")}</p>
        </>
      )}
    </>
  );
}
