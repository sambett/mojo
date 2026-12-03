/** A labelled Yes / No pair. Tapping the chosen answer again clears it (back to "not logged"). */
import { Chip } from "../../ui/controls";
import { t } from "../../i18n";

export function YesNo({ label, value, onChange }: { label: string; value: boolean | undefined; onChange: (v: boolean | undefined) => void }) {
  return (
    <div className="between">
      <span style={{ fontWeight: 600 }}>{t(label)}</span>
      <div className="row">
        <Chip pressed={value === true} onClick={() => onChange(value === true ? undefined : true)}>{t("Yes")}</Chip>
        <Chip pressed={value === false} onClick={() => onChange(value === false ? undefined : false)}>{t("No")}</Chip>
      </div>
    </div>
  );
}
