/** Settings card: how much one Water + tap adds. */
import { useMojo } from "../../state/store";
import { SelectButton } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

export function WaterSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const s = data.settings;
  return (
    <Fold title={t("Water")} summary={t("One tap adds {ml} ml", { ml: s.glassMl })}>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("One tap adds")}</span>
        <SelectButton label="One tap adds" placeholder="" value={`${s.glassMl} ml`} onClick={() => openSheet({
          type: "list", title: t("One tap adds"), value: s.glassMl,
          options: [[200, "200 ml (small cup)"], [250, "250 ml (a glass or coffee cup)"], [330, "330 ml (can)"], [500, "500 ml (bottle)"]].map(([v, l]) => ({ value: v, label: String(l) })),
          onPick: (v) => updateSettings({ glassMl: Number(v) }),
        })} />
        <span className="small muted">{t("A coffee-cup size glass is about 250 ml.")}</span>
      </div>
    </Fold>
  );
}
