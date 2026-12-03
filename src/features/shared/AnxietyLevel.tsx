/** One anxiety rating for the day (0..10). Used on the Mood page when the anxiety module is off. */
import { ANX_MAX } from "../../domain/anxiety";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export function AnxietyLevel({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="between">
        <label htmlFor="anx" style={{ fontWeight: 600 }}>{t("Anxiety today")}</label>
        <span className="num" style={{ fontWeight: 600 }}>{r.anx == null ? <span className="small muted">{t("not rated")}</span> : `${r.anx} / ${ANX_MAX}`}</span>
      </div>
      <input id="anx" type="range" min={0} max={ANX_MAX} step={1} value={r.anx ?? 0} className={r.anx == null ? "range unset" : "range"}
        aria-valuetext={r.anx == null ? t("not rated") : `${r.anx} / ${ANX_MAX}`}
        onChange={(e) => mutateDay(date, (x) => { x.anx = Number(e.target.value); })} />
      <div className="between small muted"><span>{t("0 calm")}</span><span>{t("5 a lot")}</span><span>{t("10 worst")}</span></div>
      {r.anx != null && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { delete x.anx; })}>{t("Clear")}</button>}
    </div>
  );
}
