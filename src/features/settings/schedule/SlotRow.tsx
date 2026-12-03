/** One meal or dose in a settings list: tap to edit. */
import { Icon } from "../../../ui/Icons";
import { t } from "../../../i18n";

export function SlotRow({ title, detail, onEdit }: { title: string; detail: string; onEdit: () => void }) {
  return (
    <button className="hist" onClick={onEdit} aria-label={t("Edit {name}", { name: title })}>
      <span style={{ fontWeight: 600 }}>{title}</span>
      <span style={{ gridRow: "1 / span 2", gridColumn: 2, color: "var(--muted)", transform: "rotate(-90deg)", display: "flex" }}><Icon.chev /></span>
      <span className="small muted">{detail}</span>
    </button>
  );
}

/** Save / Cancel / Delete under an edit form. */
export function FormButtons({ onSave, onCancel, onDelete, canSave }: { onSave: () => void; onCancel: () => void; onDelete?: () => void; canSave: boolean }) {
  return (
    <>
      <div className="grid2">
        <button className="btn" onClick={onCancel}>{t("Cancel")}</button>
        <button className="btn primary" onClick={onSave} disabled={!canSave}>{t("Save")}</button>
      </div>
      {onDelete && <button className="link danger-link" style={{ alignSelf: "center" }} onClick={onDelete}>{t("Remove")}</button>}
    </>
  );
}
