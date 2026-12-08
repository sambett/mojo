/**
 * Anxiety for the whole day, rated once in the evening: the average and the worst moment (0..10).
 * Asking both keeps a bad hour from colouring the whole day (end-of-day recall leans towards the peak).
 */
import { ANX_MAX, dayAnxiety, setAnxietyDay } from "../../domain/anxiety";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { LevelRow } from "./LevelRow";
import { t } from "../../i18n";

const LEVELS = Array.from({ length: ANX_MAX + 1 }, (_, i) => i);

export function AnxietyDay({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const cur = dayAnxiety(r);
  const legacy = r.anxAvg == null && !!r.anxChecks?.length;
  return (
    <div className="col" style={{ gap: 12 }}>
      <LevelRow label="Anxiety today, on average" hint="0 calm · 10 worst" levels={LEVELS} cols={6} value={r.anxAvg ?? undefined}
        onChange={(v) => mutateDay(date, (x) => setAnxietyDay(x, v, undefined))} />
      <LevelRow label="At its worst today" levels={LEVELS} cols={6} value={r.anx ?? undefined}
        onChange={(v) => mutateDay(date, (x) => setAnxietyDay(x, undefined, v))} />
      {legacy && cur.avg != null && <span className="small muted">{t("From earlier check-ins: average {a}, worst {p}.", { a: cur.avg.toFixed(1), p: cur.peak ?? "–" })}</span>}
    </div>
  );
}
