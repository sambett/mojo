/** Exposure practice: facing a feared situation on purpose. Distress 0..100 at the start, at its peak and at the end. */
import { useState } from "react";
import { dropEvent, newEventId, upsertEvent } from "../../domain/anxiety";
import type { Exposure } from "../../domain/anxiety";
import { nowHM, today } from "../../domain/dates";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { DurationInput } from "../../ui/DurationInput";
import { YesNo } from "../shared/YesNo";
import { t } from "../../i18n";

const STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

function Distress({ label, value, onChange }: { label: string; value?: number; onChange: (v?: number) => void }) {
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="between"><span style={{ fontWeight: 600 }}>{t(label)}</span><span className="num small muted">{value == null ? t("not set") : `${value} / 100`}</span></div>
      <input type="range" min={0} max={100} step={5} value={value ?? 0} className={value == null ? "range unset" : "range"} aria-label={t(label)}
        onChange={(e) => onChange(Number(e.target.value))} list="exp-steps" />
    </div>
  );
}

export function ExposureCard({ r }: { r: DayRecord }) {
  const { date, mutateDay, openSheet } = useMojo();
  const [edit, setEdit] = useState<Exposure | null>(null);
  const set = (patch: Partial<Exposure>) => setEdit((e) => (e ? { ...e, ...patch } : e));
  const list = r.exposures ?? [];
  const save = () => {
    if (!edit?.task.trim()) return openSheet({ type: "msg", title: t("What did you practise?"), text: t("A few words are enough, e.g. one stop on the U-Bahn.") });
    mutateDay(date, (x) => { x.exposures = upsertEvent(x.exposures, { ...edit, task: edit.task.trim() }); }, t("Exposure logged"));
    setEdit(null);
  };
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <datalist id="exp-steps">{STEPS.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="col"><h2>{t("Exposure practice")}</h2><span className="small muted">{t("When you faced something you fear on purpose.")}</span></div>
      {list.map((e) => (
        <button key={e.id} className="evt" onClick={() => setEdit(e)}>
          <span className="num" style={{ fontWeight: 700 }}>{e.t}</span>
          <span className="col"><strong>{e.task}</strong>
            <span className="small muted">{[e.start != null || e.peak != null || e.end != null ? `${e.start ?? "–"} → ${e.peak ?? "–"} → ${e.end ?? "–"}` : "", e.stayed != null ? t(e.stayed ? "stayed until it eased" : "stopped early") : ""].filter(Boolean).join(" · ")}</span></span>
          <span className="small muted">{t("Edit")}</span>
        </button>
      ))}
      {!edit && <button className="btn" onClick={() => setEdit({ id: newEventId("e"), t: date === today() ? nowHM() : "12:00", task: "" })}>{t("Log an exposure")}</button>}
      {edit && (
        <div className="col" style={{ gap: 12, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
          <input type="text" aria-label={t("What did you practise?")} placeholder={t("What did you practise?")} value={edit.task} maxLength={80} onChange={(e) => set({ task: e.target.value })} />
          <div className="between"><span style={{ fontWeight: 600 }}>{t("Started at")}</span>
            <button className="chip" onClick={() => openSheet({ type: "time", title: t("Started at"), value: edit.t, onSave: (tm) => set({ t: tm }) })}>{edit.t}</button></div>
          <YesNo label="Planned in advance?" value={edit.planned} onChange={(v) => set({ planned: v })} />
          <Distress label="Distress at the start" value={edit.start} onChange={(v) => set({ start: v })} />
          <Distress label="At its peak" value={edit.peak} onChange={(v) => set({ peak: v })} />
          <Distress label="At the end" value={edit.end} onChange={(v) => set({ end: v })} />
          <DurationInput id="exp-len" label="How long?" minutes={edit.min} unit="min" onChange={(min) => set({ min: min ?? undefined })} />
          <YesNo label="Stayed until the distress came down?" value={edit.stayed} onChange={(v) => set({ stayed: v })} />
          <div className="grid2">
            {list.some((x) => x.id === edit.id)
              ? <button className="btn" onClick={() => { mutateDay(date, (x) => { const n = dropEvent(x.exposures, edit.id); if (n) x.exposures = n; else delete x.exposures; }); setEdit(null); }}>{t("Delete")}</button>
              : <button className="btn" onClick={() => setEdit(null)}>{t("Cancel")}</button>}
            <button className="btn primary" onClick={save}>{t("Save")}</button>
          </div>
        </div>
      )}
    </section>
  );
}
