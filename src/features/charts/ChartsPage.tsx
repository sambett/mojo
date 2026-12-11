/**
 * Charts: one card per thing you track (see catalog.tsx for the list and the order). This page only holds the
 * period picker and shows either the cards or, when a history chart is open, the full-screen viewer.
 */
import { useState } from "react";
import { today } from "../../domain/dates";
import type { ChartKind } from "../../domain/series";
import { lastDates } from "../../domain/stats";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { t } from "../../i18n";
import { chartCards, chartTiles } from "./catalog";
import { ChartViewer } from "./ChartViewer";

const PERIODS = [7, 14, 30];

export function ChartsPage() {
  const { data } = useMojo();
  const [n, setN] = useState(14);
  const [view, setView] = useState<ChartKind | null>(null);
  if (view) return <ChartViewer kind={view} onClose={() => setView(null)} />;
  const end = today(), dates = lastDates(end, n);
  const input = { data, dates, end, openHistory: setView };
  const tiles = chartTiles(input);
  return (
    <>
      <PageHeader title={t("Charts")} />
      <p className="s13 muted">{t("Everything here comes from what you log in Mojo on this phone. Cards marked \"last 7 days\" always show the past week; the rest follow the period you pick.")}</p>
      <div className="seg" role="group" aria-label={t("Period")}>
        {PERIODS.map((p) => <button key={p} aria-pressed={p === n} onClick={() => setN(p)}>{t("{n} days", { n: p })}</button>)}
      </div>
      {!dates.some((d) => data.days[d]) ? <div className="empty">{t("No days logged in this period yet. Charts appear as you log.")}</div> : (
        <>
          {chartCards(input)}
          {tiles.length > 0 && <div className={tiles.length > 1 ? "grid2" : "col"}>{tiles}</div>}
          <p className="small muted">{t("Your own records, shown as logged. Mojo doesn't interpret them: that's for you and your psychiatrist.")}</p>
        </>
      )}
    </>
  );
}
