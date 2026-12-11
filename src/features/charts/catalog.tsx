/**
 * The list of chart cards, in the order a visit to the psychiatrist goes: mood or anxiety first, then sleep,
 * medicines and daily habits. Which cards appear follows Settings (profiles and what to track) and what has been logged.
 *
 * Two kinds of card:
 *  - history cards (life chart, sleep, doses, water, coffee…) open the scrolling full-screen viewer, which goes back in time;
 *  - every other card is wrapped in <Expandable>, which opens the same card full screen, and can be rotated.
 */
import type { ReactNode } from "react";
import { BODY_SYMPTOMS } from "../../domain/anxiety";
import { ACTIVATION, LITHIUM_CHECKS } from "../../domain/bipolar";
import { anxOn, isOn } from "../../domain/profile";
import type { TrackerId } from "../../domain/profile";
import type { ChartKind } from "../../domain/series";
import { lastDates } from "../../domain/stats";
import type { MojoData } from "../../domain/types";
import { t } from "../../i18n";
import { ActivityChart } from "./cards/ActivityChart";
import { DosesChart } from "./cards/DosesChart";
import { EnergyChart } from "./cards/EnergyChart";
import { ExposureChart } from "./cards/ExposureChart";
import { Heatmap } from "./cards/Heatmap";
import { LabsCard } from "./cards/LabsCard";
import { LifeChart } from "./cards/LifeChart";
import { MealsChart } from "./cards/MealsChart";
import { PanicCard } from "./cards/PanicCard";
import { PrnChart } from "./cards/PrnChart";
import { RhythmChart } from "./cards/RhythmChart";
import { SignsChart } from "./cards/SignsChart";
import { SleepChart } from "./cards/SleepChart";
import { SleepWindow } from "./cards/SleepWindow";
import { StressChart } from "./cards/StressChart";
import { SummaryWave } from "./cards/SummaryWave";
import type { SummaryTab } from "./cards/SummaryWave";
import { Tile } from "./cards/Tile";
import { WaterPee } from "./cards/WaterPee";
import { Expandable } from "./viewer/Expandable";

export interface CatalogInput {
  data: MojoData;
  /** The days the period picker covers, oldest first. */
  dates: string[];
  /** Today. */
  end: string;
  /** Opens the scrolling full-screen viewer for a history chart. */
  openHistory: (k: ChartKind) => void;
}

type Entry = [show: boolean, card: ReactNode];
/** The cards to show; `only` keeps just those with the given keys (the appointment view picks a few). */
const shown = (entries: Entry[], only?: string[]) => entries.filter(([ok, el]) => ok && (!only || only.includes(String((el as { key?: string }).key)))).map(([, el]) => el);
const sum = (xs?: number[]) => (xs?.length ? xs.reduce((a, b) => a + b, 0) : null);

/** The small "a day, last 7 days" tiles shown in a grid below the cards. */
export function chartTiles({ data, end, openHistory }: CatalogInput): ReactNode[] {
  const days = data.days, week = lastDates(end, 7), on = (id: TrackerId) => isOn(data.settings, id);
  return shown([
    [on("coffee"), <Tile key="coffee" title={t("Coffee")} unit=" cups" max={6} vals={week.map((d) => days[d]?.coffee ?? null)} onOpen={() => openHistory("coffee")} />],
    [on("screen"), <Tile key="screen" title={t("Screen time")} unit=" h" max={10} vals={week.map((d) => days[d]?.screen ?? null)} onOpen={() => openHistory("screen")} />],
    [on("naps"), <Tile key="naps" title={t("Naps")} unit=" min" max={120} fmt={(v) => `${Math.round(v)} min`} vals={week.map((d) => (days[d] ? sum(days[d].naps) ?? 0 : null))} onOpen={() => openHistory("naps")} />],
  ]);
}

export function chartCards({ data, dates, end, openHistory }: CatalogInput, only?: string[]): ReactNode[] {
  const s = data.settings, days = data.days, on = (id: TrackerId) => isOn(s, id);
  const any = (f: (d: string) => unknown) => dates.some((d) => days[d] && f(d));
  const tabs = ([on("mood") && "mood", on("anxiety") && "anxiety"] as const).filter(Boolean) as SummaryTab[];
  /** Wraps a card so it can open full screen and be rotated. */
  const expandable = (key: string, title: string, card: ReactNode) => <Expandable key={key} title={title}>{card}</Expandable>;

  return shown([
    [tabs.length > 0, expandable("sum", t("Summary"), <SummaryWave dates={dates} days={days} tabs={tabs} end={end} coffee={on("coffee")} />)],
    [on("mood"), <LifeChart key="lc" dates={dates} days={days} onOpen={() => openHistory("mood")} />],
    [on("mood"), expandable("energy", t("Energy"), <EnergyChart dates={dates} days={days} />)],
    [on("mood") && any((d) => days[d].act), expandable("act", t("Sped up"), <Heatmap title={t("Sped up")} hint={t("Racing thoughts, talking, plans, restlessness, spending and risks, 0–3.")} dates={dates} days={days} items={ACTIVATION} pick={(r) => r?.act} color="var(--high)" />)],
    [on("mood"), expandable("signs", t("Early signs"), <SignsChart days={days} end={end} />)],
    [anxOn(s, "panic") || (on("anxiety") && any((d) => days[d].panics?.length)), expandable("panic", t("Panic attacks"), <PanicCard dates={dates} days={days} />)],
    [on("prn") && any((d) => days[d].prn?.length), expandable("prn", t("As-needed medication"), <PrnChart dates={dates} days={days} />)],
    [on("anxiety"), expandable("exp", t("Facing and avoiding"), <ExposureChart dates={dates} days={days} />)],
    [anxOn(s, "gad") && any((d) => days[d].body), expandable("body", t("Body symptoms"), <Heatmap title={t("Body symptoms")} dates={dates} days={days} items={BODY_SYMPTOMS} pick={(r) => r?.body} />)],
    [true, expandable("stress", t("Stress or conflict"), <StressChart days={days} end={end} wins={on("mood")} />)],
    [true, <SleepChart key="sleep" dates={dates} days={days} end={end} onOpen={() => openHistory("sleep")} />],
    [true, <SleepWindow key="window" days={days} end={end} onOpen={() => openHistory("window")} />],
    [on("rhythm") && any((d) => days[d].anchors), expandable("rhythm", t("Daily rhythm"), <RhythmChart dates={dates} days={days} />)],
    [true, <DosesChart key="doses" days={days} end={end} onOpen={() => openHistory("doses")} />],
    [on("fluids") && any((d) => days[d].fx), expandable("fx", t("Body checks"), <Heatmap title={t("Body checks")} hint={t("Thirst, tremor, stomach, unsteady, 0–3 (lithium and other mood stabilisers).")} dates={dates} days={days} items={LITHIUM_CHECKS} pick={(r) => r?.fx} />)],
    [on("fluids"), <WaterPee key="water" days={days} end={end} onOpen={openHistory} />],
    [on("labs") && (data.labs?.length ?? 0) > 0, <LabsCard key="labs" labs={data.labs ?? []} />],
    [on("meals"), expandable("meals", t("Meals"), <MealsChart days={days} end={end} />)],
    [on("walk") || on("daylight"), expandable("act2", t("Walk and daylight"), <ActivityChart dates={dates} days={days} walk={on("walk")} daylight={on("daylight")} />)],
  ], only);
}
