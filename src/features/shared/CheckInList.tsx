/** The day's check-ins as chips: tap the time to change it, × to remove, "+ New check-in now" to start another. Shared by mood and anxiety. */
import { t } from "../../i18n";

export function CheckInList({ items, editIdx, isToday, canStartNew, forceNew, onEditTime, onRemove, onNew }: {
  items: { t: string; text: string }[];
  editIdx: number;
  isToday: boolean;
  canStartNew: boolean;
  forceNew: boolean;
  onEditTime: (i: number) => void;
  onRemove: (i: number) => void;
  onNew: () => void;
}) {
  if (!items.length) return null;
  return (
    <div className="col" style={{ gap: 6, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
      <span className="small muted">{t(isToday ? "Check-ins today · tap the time to change it, × to remove" : "Check-ins this day · tap the time to change it, × to remove")}</span>
      <div className="checks">
        {items.map((c, i) => (
          <span key={i} className="row" style={{ gap: 2 }}>
            <button className="chip" aria-pressed={i === editIdx} onClick={() => onEditTime(i)}>{c.t} · {c.text}</button>
            <button className="link" aria-label={t("Remove the {time} check-in", { time: c.t })} onClick={() => onRemove(i)}>×</button>
          </span>
        ))}
      </div>
      {isToday && canStartNew && <button className="link" style={{ alignSelf: "flex-start" }} onClick={onNew}>{t("+ New check-in now")}</button>}
      {forceNew && <span className="small muted">{t("Your next tap starts a new check-in.")}</span>}
    </div>
  );
}
