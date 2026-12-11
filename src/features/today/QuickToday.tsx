/**
 * "Just tonight": the few things that matter most, for days when everything else is too much. Bedtime, today's mood,
 * and doses. Everything else is one tap away ("Show everything"), and nothing is lost by using only this.
 */
import { scheduleOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { LifeChartCard } from "../mood/LifeChartCard";
import { BedTonight } from "./BedTonight";
import { DoseSlotRow } from "./DoseSlotRow";
import { t } from "../../i18n";
import { isOn } from "../../domain/profile";

export function QuickToday({ r }: { r: DayRecord }) {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const doses = scheduleOf(s).doses;
  return (
    <>
      <section className="card pad col" style={{ gap: 12 }}>
        <div className="col" style={{ gap: 2 }}>
          <h2>{t("Just the basics")}</h2>
          <span className="small muted">{t("Doses, mood and bedtime. That's already a good log.")}</span>
        </div>
        {doses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
      </section>
      {isOn(s, "mood") && <LifeChartCard r={r} />}
      <section className="card pad col" style={{ gap: 12 }}><BedTonight /></section>
      <button className="link" style={{ alignSelf: "center" }} onClick={() => updateSettings({ quickToday: false })}>{t("Show everything")}</button>
    </>
  );
}
