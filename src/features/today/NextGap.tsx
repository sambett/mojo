import { diffDays, fmtDate, today } from "../../domain/dates";
import { gapDays } from "../../domain/rules";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

/** While filling in past days: jump to the next day with nothing logged, or back to today. */
export function NextGap({ date }: { date: string }) {
  const { data, setDate, recallOnFill } = useMojo();
  const t0 = today();
  const next = gapDays(data.days, t0, Math.max(data.settings.gapDays || 7, diffDays(date, t0))).find((d) => d > date);
  return (
    <div className="row" style={{ gap: 14, flexWrap: "wrap" }}>
      {next && <button className="link" onClick={() => { recallOnFill([next]); setDate(next); }}>{t("Next missing day: {day} →", { day: fmtDate(next, { weekday: "short", day: "numeric" }) })}</button>}
      <button className="link" onClick={() => setDate(t0)}>{t("Back to today")}</button>
    </div>
  );
}
