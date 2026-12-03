/** A clock time with "Now" and "Edit / Set time" (bedtime, wake time). */
import { t } from "../../i18n";

export function TimeBox({ label, value, onNow, onEdit, showNow }: { label: string; value?: string; onNow: () => void; onEdit: () => void; showNow: boolean }) {
  return (
    <div className="field col">
      <span className="small muted">{t(label)}</span>
      <span className="num" style={{ fontSize: 22, fontWeight: 600 }}>{value ?? "–"}</span>
      <div className="row" style={{ gap: 14 }}>
        {showNow && <button className="link" onClick={onNow}>{t("Now")}</button>}
        <button className="link" onClick={onEdit}>{t(value ? "Edit" : "Set time")}</button>
      </div>
    </div>
  );
}
