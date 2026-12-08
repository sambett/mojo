/** Through the day: water, peeing, coffee, naps (each only if tracked), midday doses, meals and their pills, walk and daylight. */
import { isOn } from "../../domain/profile";
import { scheduleOf, sectionOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Counter } from "../../ui/controls";
import { DoseSlotRow } from "./DoseSlotRow";
import { LithiumChecks } from "./LithiumChecks";
import { MealsBlock } from "./MealsBlock";
import { napLabel, useActions } from "./useActions";
import { WalkDaylight } from "./WalkDaylight";
import { t } from "../../i18n";

export function DayBody({ r, past, water, coffee }: { r: DayRecord; past: boolean; water: string; coffee: string }) {
  const a = useActions();
  const { data } = useMojo();
  const s = data.settings;
  const doses = scheduleOf(s).doses.filter((d) => !d.meal && sectionOf(d) === "day");
  const peeCount = r.pees ?? 0;
  return (
    <>
      {isOn(s, "fluids") && <>
        <Counter label={<>{t("Water")} <span className="num">{water}</span></>} sub={`${r.glasses ?? 0} × ${s.glassMl} ml`} onMinus={() => a.bump("glasses", -1)} onPlus={() => a.bump("glasses", 1)} minusLabel="Remove a glass" plusLabel="Add a glass" />
        <Counter label={<>{t("Peed")} <span className="num">{peeCount}</span> {t(peeCount === 1 ? "time" : "times")}</>} sub={t("{n} of them at night", { n: r.nightPees ?? 0 })} onMinus={() => a.bump("pees", -1)} onPlus={() => a.bump("pees", 1)} minusLabel="Remove one" plusLabel="Log one now" />
        <LithiumChecks r={r} />
      </>}
      {isOn(s, "coffee") && <Counter label={<>{t("Coffee")} <span className="num">{coffee}</span></>} sub={t("Tap + for each cup")} onMinus={() => a.bump("coffee", -1)} onPlus={() => a.bump("coffee", 1)} minusLabel="One cup less" plusLabel="One more cup" />}
      {isOn(s, "naps") && (
        <Counter
          label={<>{t("Naps")} <span className="num">{r.naps?.length ?? 0}</span></>}
          sub={r.naps?.length ? `${r.naps.map(napLabel).join(" + ")} · ${t("{time} in total", { time: napLabel(r.naps.reduce((x, y) => x + y, 0)) })}` : t("Tap + after a nap, then pick how long")}
          onMinus={a.removeNap} onPlus={a.addNap} minusLabel="Remove the last nap" plusLabel="Log a nap" />
      )}
      {doses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
      <MealsBlock r={r} past={past} showMeals={isOn(s, "meals")} />
      <WalkDaylight r={r} />
    </>
  );
}
