/**
 * As-needed (PRN) doses: each one with the time, dose, reason, and anxiety before and after (0..10).
 * Psychiatrists check medication use and effects at every visit; this is that record.
 */
import { useState } from "react";
import { dropEvent, newEventId, PRN_REASONS, upsertEvent } from "../../domain/anxiety";
import type { Prn } from "../../domain/anxiety";
import { nowHM, today } from "../../domain/dates";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { LevelRow } from "./LevelRow";
import { t } from "../../i18n";

const L11 = Array.from({ length: 11 }, (_, i) => i);
const reasonLabel = (id?: string) => t(PRN_REASONS.find(([k]) => k === id)?.[1] ?? "");

export function PrnCard({ r }: { r: DayRecord }) {
  const { date, mutateDay, openSheet, data } = useMojo();
  const [edit, setEdit] = useState<Prn | null>(null);
  // Medication names used before, newest first, so a repeat dose is one tap.
  const known = Array.from(new Set(Object.keys(data.days).sort().reverse().flatMap((d) => (data.days[d].prn ?? []).map((p) => `${p.med}|${p.dose ?? ""}`)))).slice(0, 4);
  const start = (seed?: Partial<Prn>) => setEdit({ id: newEventId("m"), t: date === today() ? nowHM() : "12:00", med: "", ...seed });
  const set = (patch: Partial<Prn>) => setEdit((e) => (e ? { ...e, ...patch } : e));
  const save = () => {
    if (!edit?.med.trim()) return openSheet({ type: "msg", title: t("Which medication?"), text: t("Type the name of the medication you took.") });
    const clean = { ...edit, med: edit.med.trim(), dose: edit.dose?.trim() || undefined };
    mutateDay(date, (x) => { x.prn = upsertEvent(x.prn, clean); }, t("As-needed dose logged · {time}", { time: clean.t }));
    setEdit(null);
  };
  const del = (id: string) => { mutateDay(date, (x) => { const n = dropEvent(x.prn, id); if (n) x.prn = n; else delete x.prn; }, t("Removed")); setEdit(null); };
  const list = r.prn ?? [];
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>{t("As-needed medication")}</h2><span className="small muted">{t("Each extra dose you took, and how much it helped.")}</span></div>
      {list.map((p) => (
        <button key={p.id} className="evt" onClick={() => setEdit(p)}>
          <span className="num" style={{ fontWeight: 700 }}>{p.t}</span>
          <span className="col"><strong>{p.med}{p.dose ? ` · ${p.dose}` : ""}</strong>
            <span className="small muted">{[reasonLabel(p.reason), p.before != null ? `${t("before")} ${p.before}` : "", p.after != null ? `${t("after")} ${p.after}` : t("rate how it helped")].filter(Boolean).join(" · ")}</span></span>
          <span className="small muted">{t("Edit")}</span>
        </button>
      ))}
      {!edit && (
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {known.map((k) => { const [med, dose] = k.split("|"); return <Chip key={k} pressed={false} onClick={() => start({ med, dose: dose || undefined })}>+ {med}{dose ? ` ${dose}` : ""}</Chip>; })}
          <button className="btn" onClick={() => start()}>{t(known.length ? "Other" : "Log an as-needed dose")}</button>
        </div>
      )}
      {edit && (
        <div className="col" style={{ gap: 12, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
          <div className="grid2">
            <input type="text" aria-label={t("Medication")} placeholder={t("Medication")} value={edit.med} maxLength={40} onChange={(e) => set({ med: e.target.value })} />
            <input type="text" aria-label={t("Dose")} placeholder={t("Dose, e.g. 0.5 mg")} value={edit.dose ?? ""} maxLength={20} onChange={(e) => set({ dose: e.target.value })} />
          </div>
          <div className="between"><span style={{ fontWeight: 600 }}>{t("Taken at")}</span>
            <button className="chip" onClick={() => openSheet({ type: "time", title: t("Taken at"), value: edit.t, onSave: (tm) => set({ t: tm }) })}>{edit.t}</button></div>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {PRN_REASONS.map(([id, l]) => <Chip key={id} pressed={edit.reason === id} onClick={() => set({ reason: edit.reason === id ? undefined : id })}>{t(l)}</Chip>)}
          </div>
          <LevelRow label="Anxiety before" levels={L11} cols={6} value={edit.before} onChange={(v) => set({ before: v ?? undefined })} />
          <LevelRow label="30–60 min later" hint="fill in later if you like" levels={L11} cols={6} value={edit.after} onChange={(v) => set({ after: v ?? undefined })} />
          <div className="grid2">
            {list.some((p) => p.id === edit.id) ? <button className="btn" onClick={() => del(edit.id)}>{t("Delete")}</button> : <button className="btn" onClick={() => setEdit(null)}>{t("Cancel")}</button>}
            <button className="btn primary" onClick={save}>{t("Save")}</button>
          </div>
        </div>
      )}
    </section>
  );
}
