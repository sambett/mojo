import { LANGS } from "../../i18n";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export /** Language of the screens. Data (Excel row, CSV, statuses) always stays in English. */
function LanguagePicker() {
  const { data, updateSettings } = useMojo();
  return (
    <div className="col" style={{ gap: 6 }}>
      <span className="lab">{t("Language")}</span>
      <div className="seg">
        {LANGS.map(([v, l]) => <button key={v} aria-pressed={(data.settings.lang ?? "en") === v} onClick={() => updateSettings({ lang: v })}>{l}</button>)}
      </div>
      <span className="small muted">{t("Only the screens change. Your Excel row and backups stay in English.")}</span>
    </div>
  );
}
