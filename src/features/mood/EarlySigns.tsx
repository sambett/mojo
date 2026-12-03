import { signsList } from "../../domain/signals";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { t } from "../../i18n";

/**
 * Early signs: your own yes/no list (Settings › My early signs). Once you tap one, the others you see are saved as "no",
 * so Excel gets Y / N instead of blanks. "None today" marks them all no.
 */
export function EarlySigns({ r }: { r: DayRecord }) {
  const { data, date, mutateDay } = useMojo();
  const shown = signsList(data.settings.signs).filter((s) => s.on);
  const reviewed = !!r.signs;
  const toggle = (id: string) => mutateDay(date, (x) => {
    const next = { ...(x.signs ?? {}) };
    shown.forEach((s) => { if (next[s.id] === undefined) next[s.id] = false; });
    next[id] = !next[id];
    x.signs = next;
  });
  const none = () => mutateDay(date, (x) => { const next = { ...(x.signs ?? {}) }; shown.forEach((s) => { next[s.id] = false; }); x.signs = next; });
  const allNo = reviewed && shown.every((s) => r.signs?.[s.id] === false);
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="between">
        <span className="lab">{t("Early signs today")}</span>
        <a className="link" href="#settings" style={{ fontSize: 12 }}>{t("Edit list")}</a>
      </div>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        {shown.map((s) => <Chip key={s.id} check pressed={r.signs?.[s.id] === true} onClick={() => toggle(s.id)}>{t(s.label)}</Chip>)}
        <Chip pressed={allNo} onClick={none}>{t("None today")}</Chip>
      </div>
      <span className="small muted">{reviewed ? t("Saved. The first four go to Excel as Y / N.") : t("Tap what you noticed today, or None today.")}</span>
      {reviewed && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { delete x.signs; })}>{t("Clear")}</button>}
    </div>
  );
}
