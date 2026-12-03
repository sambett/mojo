/** Energy today, −3..+3 compared with your usual. Tap the same value again to clear. */
import { ENERGY_MAX, ENERGY_MIN, ENERGY_WORDS } from "../../domain/signals";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

const VALUES = Array.from({ length: ENERGY_MAX - ENERGY_MIN + 1 }, (_, i) => ENERGY_MIN + i);

export function EnergyField({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t("Energy today")}{r.energy != null && <span className="mood-word"> · {t(ENERGY_WORDS[r.energy])}</span>}</span>
        <span className="small muted">{t("compared with your usual")}</span>
      </div>
      <div className="energy7" role="group" aria-label={t("Energy today, −3 to +3")}>
        {VALUES.map((v) => (
          <button key={v} className="q" aria-pressed={r.energy === v} aria-label={`${v > 0 ? "+" : ""}${v}, ${t(ENERGY_WORDS[v])}`}
            onClick={() => mutateDay(date, (x) => { if (x.energy === v) delete x.energy; else x.energy = v; })}>{v > 0 ? `+${v}` : v}</button>
        ))}
      </div>
    </div>
  );
}
