/** Settings card: choose which early signs show on Today, and add your own. The first four fill Excel columns I..L. */
import { useState } from "react";
import { signsList } from "../../domain/signals";
import type { Pole, Sign } from "../../domain/signals";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

export const MAX_CUSTOM_SIGNS = 12;
const POLES: [Pole, string][] = [["up", "Going up"], ["down", "Going down"], ["other", "Either"]];

export function SignsSettings() {
  const { data, updateSettings, openSheet } = useMojo();
  const list = signsList(data.settings.signs);
  const [label, setLabel] = useState("");
  const [pole, setPole] = useState<Pole>("up");
  const save = (next: Sign[]) => updateSettings({ signs: next });
  const custom = list.filter((s) => s.custom);

  const add = () => {
    const l = label.trim();
    if (!l) return;
    if (custom.length >= MAX_CUSTOM_SIGNS) return openSheet({ type: "msg", title: t("List is full"), text: t("Hide or delete one of your own signs first.") });
    save([...list, { id: "c" + Date.now().toString(36), label: l, pole, on: true, custom: true }]);
    setLabel("");
  };
  const remove = (s: Sign) => openSheet({
    type: "confirm", title: t("Delete this sign?"), text: t("Days where you marked it keep their answer in the backup."), confirmLabel: t("Delete"), danger: true,
    onConfirm: () => save(list.filter((x) => x.id !== s.id)),
  });

  return (
    <Fold title={t("My early signs")} summary={t("{n} shown each evening", { n: list.filter((x) => x.on).length })}>
      <span className="s13 muted">{t("Your personal warning signs, asked each evening as yes / no. Most people can learn which ones come first for them; your psychiatrist can help pick them.")}</span>
      <div className="col" style={{ gap: 6 }}>
        {list.map((s) => (
          <div key={s.id} className="between" style={{ gap: 8, paddingTop: 6, borderTop: "1px solid var(--divider)" }}>
            <div className="col" style={{ minWidth: 0 }}>
              <span style={{ fontWeight: 600 }}>{t(s.label)}</span>
              <span className="small muted">{t(POLES.find(([p]) => p === s.pole)![1])}{s.col ? ` · ${t("Excel column {c}", { c: "IJKL"[s.col - 8] })}` : ""}</span>
            </div>
            <div className="row" style={{ gap: 4 }}>
              <Chip pressed={s.on} onClick={() => save(list.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)))}>{t(s.on ? "Shown" : "Hidden")}</Chip>
              {s.custom && <button className="link" aria-label={t("Delete this sign?")} onClick={() => remove(s)}>×</button>}
            </div>
          </div>
        ))}
      </div>
      <div className="col" style={{ gap: 8, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
        <span className="lab">{t("Add your own")}</span>
        <input type="text" value={label} maxLength={60} placeholder={t("e.g. talking much faster")} aria-label={t("Add your own")} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <div className="seg" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
          {POLES.map(([p, l]) => <button key={p} aria-pressed={pole === p} onClick={() => setPole(p)}>{t(l)}</button>)}
        </div>
        <button className="btn" onClick={add} disabled={!label.trim()}>{t("Add sign")}</button>
      </div>
    </Fold>
  );
}
