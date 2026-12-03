/** Walk as a minute range (Excel "Walk?" still gets Y / N) and daylight typed as minutes or hours (Excel gets hours). */
import { WALK_LEVELS, DAYLIGHT_LEVELS } from "../../domain/signals";
import { toHours } from "../../domain/duration";
import { isOn } from "../../domain/profile";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { DurationInput } from "../../ui/DurationInput";
import { t } from "../../i18n";

export function WalkDaylight({ r }: { r: DayRecord }) {
  const { data, date, mutateDay } = useMojo();
  const showWalk = isOn(data.settings, "walk"), showDay = isOn(data.settings, "daylight");
  if (!showWalk && !showDay) return null;
  const walkLvl = r.walkLvl ?? (r.walk === "N" ? 0 : undefined);
  const legacyDay = r.dayMin == null && r.dayLvl != null ? DAYLIGHT_LEVELS[r.dayLvl] : null;
  return (
    <div className="col" style={{ gap: 12, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
      {showWalk && (
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Walk or exercise today")}</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {WALK_LEVELS.map((l, i) => (
              <Chip key={l} pressed={walkLvl === i} onClick={() => mutateDay(date, (x) => {
                if (x.walkLvl === i) { delete x.walkLvl; delete x.walk; } else { x.walkLvl = i; x.walk = i > 0 ? "Y" : "N"; }
              })}>{t(l)}</Chip>
            ))}
          </div>
        </div>
      )}
      {showDay && (
        <div className="col" style={{ gap: 6 }}>
          <DurationInput key={date} id="daylight" label="Daylight outdoors" minutes={r.dayMin} unit={r.dayUnit} noneChip
            onChange={(min, unit) => mutateDay(date, (x) => {
              delete x.dayLvl;
              if (min == null) { delete x.dayMin; delete x.dayUnit; delete x.dayAM; return; }
              x.dayMin = min; x.dayUnit = unit;
              if (min === 0) delete x.dayAM;
            })} />
          {legacyDay && <span className="small muted">{t("Logged earlier as: {v}", { v: t(legacyDay) })}</span>}
          {(r.dayMin ?? 0) > 0 && <Chip check pressed={!!r.dayAM} onClick={() => mutateDay(date, (x) => { x.dayAM = !x.dayAM; })}>{t("Some of it before noon")}</Chip>}
          <span className="small muted">{(r.dayMin ?? 0) > 0 ? t("Excel gets {h} hours.", { h: toHours(r.dayMin ?? 0) }) + " " : ""}{t("Morning light helps keep your body clock steady.")}</span>
        </div>
      )}
    </div>
  );
}
