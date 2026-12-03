/** Settings card: which missed days Today asks about, and which day a night belongs to. */
import { useMojo } from "../../state/store";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

export function DaysSettings() {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const gap = s.gapDays ?? 7;
  return (
    <Fold title={t("How days are counted")} summary={gap ? t("Asks about missed days in the last {n} days", { n: gap }) : t("Doesn't ask about missed days")}>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Ask about days I missed")}</span>
        <div className="seg" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
          {([[3, "3 days"], [7, "7 days"], [14, "14 days"], [0, "Off"]] as const).map(([v, l]) => (
            <button key={v} aria-pressed={(s.gapDays ?? 7) === v} onClick={() => updateSettings({ gapDays: v })}>{t(l)}</button>
          ))}
        </div>
        <span className="small muted">{t("Today asks you to fill in days with nothing logged in this window. They're tagged [recalled].")}</span>
      </div>
      <p className="s13 muted">{t("A night belongs to the day you wake up. Tapping \"Went to bed\" at 23:40 on Friday puts it on Saturday's row, the same way as in Excel.")}</p>
    </Fold>
  );
}
