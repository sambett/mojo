/**
 * Today's mood, once a day (best in the evening): "down" and "up" rated 0..4 by how much they got in the way,
 * like the NIMH life chart psychiatrists use. Replaces the older "Mood now" check-ins; those days still show.
 */
import { today } from "../../domain/dates";
import { LC_LEVELS } from "../../domain/bipolar";
import { dayLC, isMixedLC, setLC } from "../../domain/mood";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { LevelRow } from "../shared/LevelRow";
import { t } from "../../i18n";

const LEVELS = [0, 1, 2, 3, 4];

export function LifeChartCard({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const isToday = date === today();
  const rated = r.lcDown != null || r.lcUp != null;
  const old = !rated ? dayLC(r) : null;
  const lc = dayLC(r);
  const set = (side: "down" | "up") => (v: number | null) => mutateDay(date, (x) => setLC(x, side, v), v == null ? undefined : `${t(side === "down" ? "Down" : "Up")} · ${t(LC_LEVELS[v].word)}`);
  const anchor = (side: "down" | "up", v: number | undefined) => (v == null ? "" : t(LC_LEVELS[v][side]));
  return (
    <section id="mood-card" className="card pad col" style={{ gap: 14, scrollMarginTop: 12 }} aria-label={t("Mood today")}>
      <div className="col" style={{ gap: 2 }}>
        <h2>{t(isToday ? "Mood today" : "Mood that day")}</h2>
        <span className="small muted">{t("Once a day, looking back over the whole day. Rate how much it got in the way, not just how it felt.")}</span>
      </div>
      <div className="col" style={{ gap: 4 }}>
        <LevelRow label="Down" hint="low, flat, slowed" tone="down" levels={LEVELS} value={r.lcDown} onChange={set("down")} word={(v) => LC_LEVELS[v].word} />
        <span className="anchor">{anchor("down", r.lcDown)}</span>
      </div>
      <div className="col" style={{ gap: 4 }}>
        <LevelRow label="Up" hint="high, wired, sped up" tone="up" levels={LEVELS} value={r.lcUp} onChange={set("up")} word={(v) => LC_LEVELS[v].word} />
        <span className="anchor">{anchor("up", r.lcUp)}</span>
      </div>
      <div className="between small muted"><span>{t("0 none")}</span><span>{t("1 mild")}</span><span>{t("2–3 moderate")}</span><span>{t("4 severe")}</span></div>
      {rated && isMixedLC(lc) && <span className="s13 muted">{t("Both down and up today: it shows as a mixed day on the chart.")}</span>}
      {old && <span className="small muted">{t("From earlier check-ins: down {d}, up {u} on this scale. Tap to rate the day instead.", { d: old.down, u: old.up })}</span>}
    </section>
  );
}
