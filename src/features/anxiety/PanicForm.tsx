/** Log or edit one panic attack: when, how bad at its worst, how long, symptoms, situation, and whether you left. */
import { useState } from "react";
import { nowHM, today } from "../../domain/dates";
import { addOrReplacePanic, PANIC_SYMPTOMS, removePanic, severityWord } from "../../domain/anxiety";
import type { Panic } from "../../domain/anxiety";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { DurationInput } from "../../ui/DurationInput";
import { Icon } from "../../ui/Icons";
import { YesNo } from "../shared/YesNo";
import { t } from "../../i18n";

export const PANIC_MAX_MIN = 4 * 60; // a single attack longer than 4 hours is almost certainly a typo
const PEAKS = Array.from({ length: 10 }, (_, i) => i + 1);
const newId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export function PanicForm({ edit, onDone }: { edit?: Panic; onDone: () => void }) {
  const { date, mutateDay, openSheet } = useMojo();
  const [p, setP] = useState<Panic>(() => edit ?? { id: newId(), t: date === today() ? nowHM() : "12:00", peak: 0 });
  const set = (patch: Partial<Panic>) => setP((x) => ({ ...x, ...patch }));
  const toggleSymptom = (id: string) => set({ symptoms: p.symptoms?.includes(id) ? p.symptoms.filter((s) => s !== id) : [...(p.symptoms ?? []), id] });

  const save = () => {
    if (!p.peak) return openSheet({ type: "msg", title: t("How bad was it?"), text: t("Pick how strong it was at its worst, from 1 to 10.") });
    const clean: Panic = { ...p, where: p.where?.trim() || undefined, symptoms: p.symptoms?.length ? p.symptoms : undefined };
    mutateDay(date, (x) => addOrReplacePanic(x, clean), t("Panic attack logged · {time}", { time: clean.t }));
    onDone();
  };
  const del = () => openSheet({
    type: "confirm", title: t("Delete this panic attack?"), confirmLabel: t("Delete"), danger: true,
    onConfirm: () => { mutateDay(date, (x) => removePanic(x, p.id), t("Panic attack removed")); onDone(); },
  });

  return (
    <>
      <header className="between">
        <button className="iconbtn" onClick={onDone} aria-label={t("Back")}><Icon.left /></button>
        {edit && <button className="link danger-link" onClick={del}>{t("Delete")}</button>}
      </header>
      <h1>{t(edit ? "Edit panic attack" : "Log a panic attack")}</h1>
      <p className="s13 muted">{t("Only the peak is needed. Everything else is optional and helps you and your doctor see patterns.")}</p>
      <section className="card pad col" style={{ gap: 14 }}>
        <div className="between">
          <span style={{ fontWeight: 600 }}>{t("Started at")}</span>
          <button className="chip" onClick={() => openSheet({ type: "time", title: t("Started at"), value: p.t, onSave: (tm) => set({ t: tm }) })}>{p.t}</button>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span style={{ fontWeight: 600 }}>{t("At its worst, 1 to 10")}{p.peak > 0 && <span className="mood-word"> · {t(severityWord(p.peak))}</span>}</span>
          <div className="anx11" role="group" aria-label={t("At its worst, 1 to 10")} style={{ gridTemplateColumns: "repeat(5,minmax(0,1fr))" }}>
            {PEAKS.map((v) => <button key={v} className="q" aria-pressed={p.peak === v} onClick={() => set({ peak: v })}>{v}</button>)}
          </div>
        </div>
        <DurationInput id="panic-length" label="How long did it last?" minutes={p.min} unit={p.unit} maxMin={PANIC_MAX_MIN}
          onChange={(min, unit) => set(min == null ? { min: undefined, unit: undefined } : { min, unit })} />
      </section>
      <section className="card pad col" style={{ gap: 10 }}>
        <span className="lab">{t("What did you feel?")}</span>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {PANIC_SYMPTOMS.map(([id, label]) => <Chip key={id} check pressed={!!p.symptoms?.includes(id)} onClick={() => toggleSymptom(id)}>{t(label)}</Chip>)}
        </div>
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <label className="lab" htmlFor="panic-where">{t("Where were you, what was happening?")}</label>
        <input id="panic-where" type="text" maxLength={120} value={p.where ?? ""} placeholder={t("e.g. on the U-Bahn, before a meeting")} onChange={(e) => set({ where: e.target.value })} />
        <YesNo label="Did you leave or escape the situation?" value={p.left} onChange={(v) => set({ left: v })} />
      </section>
      <div className="grid2">
        <button className="btn" onClick={onDone}>{t("Cancel")}</button>
        <button className="btn primary" onClick={save}>{t("Save")}</button>
      </div>
    </>
  );
}
