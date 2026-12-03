/** Stress or conflict today: none / some / a lot. Shared by the Mood and Anxiety pages; fills Excel column P. */
import { STRESS_LEVELS } from "../../domain/signals";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export function StressField({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  return (
    <div className="col" style={{ gap: 6 }}>
      <span className="lab">{t("Stress or conflict today")}</span>
      <div className="seg" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        {STRESS_LEVELS.map((l, i) => <button key={l} aria-pressed={r.stress === i} onClick={() => mutateDay(date, (x) => { if (x.stress === i) delete x.stress; else x.stress = i; })}>{t(l)}</button>)}
      </div>
    </div>
  );
}
