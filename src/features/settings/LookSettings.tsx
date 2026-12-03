/** Settings card: screen language, dark mode, and how your Excel writes decimals. */
import { decimalSep } from "../../domain/excel";
import type { ThemeChoice } from "../../domain/types";
import { LANGS } from "../../i18n";
import { useMojo } from "../../state/store";
import { Fold } from "../../ui/Fold";
import { LanguagePicker } from "./LanguagePicker";
import { t } from "../../i18n";

export function LookSettings() {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const langName = LANGS.find(([v]) => v === (s.lang ?? "en"))?.[1] ?? "English";
  return (
    <Fold title={t("Language and Excel")} summary={`${langName} · ${t("decimals")} ${decimalSep(s) === "," ? "7,5" : "7.5"}`}>
      <LanguagePicker />
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Dark mode")}</span>
        <div className="seg">
          {([["auto", "After 21:00"], ["light", "Always light"], ["dark", "Always dark"]] as [ThemeChoice, string][]).map(([v, l]) => (
            <button key={v} aria-pressed={s.theme === v} onClick={() => updateSettings({ theme: v })}>{t(l)}</button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Your Excel writes decimals as")}</span>
        <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
          {([[".", "7.5 (point)"], [",", "7,5 (comma)"]] as const).map(([v, l]) => (
            <button key={v} aria-pressed={decimalSep(s) === v} onClick={() => updateSettings({ decimal: v })}>{t(l)}</button>
          ))}
        </div>
        <span className="small muted">{t("If sleep hours or water show as text or dates in Excel, switch this.")}</span>
      </div>
    </Fold>
  );
}
