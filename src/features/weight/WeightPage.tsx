import { useRef, useState } from "react";
import { WeightViewer } from "./WeightViewer";
import { fmtDate, parseDate, today } from "../../domain/dates";
import { decimalSep, formatNumber } from "../../domain/excel";
import type { WeightEntry } from "../../domain/types";
import { sendRowsToExcel } from "../../platform/excelShare";
import { useMojo } from "../../state/store";
import { PageHeader, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { buildHistory } from "../../domain/medications";
import { bandsIn, changesByDate } from "../../domain/timeline";
import { ChangeLines, MED_ROW, MedRows } from "../../ui/MedBand";
import { t } from "../../i18n";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function WeightPage() {
  const { data, updateData, openSheet } = useMojo();
  const sep = decimalSep(data.settings);
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState("");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<WeightEntry | null>(null);
  const [full, setFull] = useState(false);
  const formRef = useRef<HTMLElement>(null);
  const list = [...data.weights].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const kgFmt = (v: number) => formatNumber(v, sep);

  const reset = () => { setEditing(null); setKg(""); setNote(""); setDate(today()); };
  const save = () => {
    const v = Number(kg.replace(",", "."));
    if (!v || v < 20 || v > 400) return openSheet({ type: "msg", title: t("Check the weight"), text: t("Type the weight in kg, for example 82.5.") });
    const entry = { date, kg: v, note: note.trim() || undefined };
    if (editing) updateData((d) => { d.weights = d.weights.map((x) => (x.id === editing.id ? { ...x, ...entry } : x)); });
    else updateData((d) => { d.weights.push({ id: uid(), ...entry }); });
    reset();
  };
  const startEdit = (w: WeightEntry) => {
    setEditing(w); setDate(w.date); setKg(kgFmt(w.kg)); setNote(w.note ?? "");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const remove = (w: WeightEntry) => openSheet({
    type: "confirm", danger: true, confirmLabel: t("Delete"),
    title: t("Delete this weight?"),
    text: `${kgFmt(w.kg)} kg on ${fmtDate(w.date, { day: "numeric", month: "short", year: "numeric" })} will be removed. This can't be undone.`,
    onConfirm: () => { updateData((d) => { d.weights = d.weights.filter((x) => x.id !== w.id); }); reset(); },
  });

  const latest = list[list.length - 1], prev = list[list.length - 2], first = list[0];
  const diff = (a?: WeightEntry, b?: WeightEntry) => (a && b ? `${a.kg - b.kg >= 0 ? "+" : "−"}${kgFmt(Math.abs(a.kg - b.kg))} kg` : "–");

  if (full && list.length) return <WeightViewer list={list} kgFmt={kgFmt} onClose={() => setFull(false)} />;

  return (
    <>
      <PageHeader title={t("Weight")} />
      <section ref={formRef} className={editing ? "card pad col editing" : "card pad col"} style={{ gap: 12, scrollMarginTop: 80 }}>
        <h2>{t(editing ? "Edit weight" : "Add a weight")}</h2>
        <div className="grid2">
          <div className="col" style={{ gap: 6 }}>
            <span className="lab">{t("Date")}</span>
            <SelectButton label={`Weight date, now ${date}`} placeholder="" icon={<Icon.cal />} value={fmtDate(date, { day: "numeric", month: "short", year: "numeric" })}
              onClick={() => openSheet({ type: "calendar", title: t("Date of the weight"), value: date, onPick: setDate })} />
          </div>
          <div className="col" style={{ gap: 6 }}>
            <label className="lab" htmlFor="kg">{t("Weight (kg)")}</label>
            <input id="kg" type="text" inputMode="decimal" value={kg} placeholder={t("e.g. 82.5")} onChange={(e) => setKg(e.target.value)} />
          </div>
        </div>
        <input type="text" value={note} placeholder={t("Note (optional), e.g. doctor's scale")} aria-label={t("Note")} onChange={(e) => setNote(e.target.value)} />
        {editing ? (
          <>
            <div className="grid2">
              <button className="btn" onClick={reset}>{t("Cancel")}</button>
              <button className="btn primary" onClick={save}>{t("Save changes")}</button>
            </div>
            <button className="linkbtn danger-link" onClick={() => remove(editing)}><Icon.trash />{" "}{t("Delete this weight")}</button>
          </>
        ) : <button className="btn primary" onClick={save}>{t("Add")}</button>}
      </section>

      {list.length === 0 ? <div className="empty">{t("No weights yet. Add your old readings with their dates, the chart sorts them.")}</div> : (
        <>
          <section className="card pad col" style={{ gap: 12 }}>
            <div className="grid2">
              <div className="col"><span className="small muted">{t("Latest")}</span><span className="num" style={{ fontSize: 24, fontWeight: 600 }}>{kgFmt(latest.kg)} kg</span><span className="small muted">{fmtDate(latest.date, { day: "numeric", month: "short", year: "numeric" })}</span></div>
              <div className="col" style={{ gap: 4 }}>
                <span className="small muted">{t("Since previous:")}{" "}<strong style={{ color: "var(--ink)" }}>{diff(latest, prev)}</strong></span>
                <span className="small muted">{t("Since first ({year}):", { year: first.date.slice(0, 4) })} <strong style={{ color: "var(--ink)" }}>{diff(latest, first)}</strong></span>
              </div>
            </div>
            <button className="chart-tap" onClick={() => setFull(true)} aria-label={t("Open the weight chart full screen")}><WeightChart list={list} kgFmt={kgFmt} /></button>
            <button className="linkbtn" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6, padding: 0 }} onClick={() => setFull(true)}><Icon.expand />{" "}{t("Open full screen")}</button>
          </section>
          <div className="list">
            {[...list].reverse().map((w) => (
              <button key={w.id} className="hist" aria-pressed={editing?.id === w.id} onClick={() => startEdit(w)} aria-label={`${kgFmt(w.kg)} kg on ${w.date}, tap to edit`}>
                <span style={{ fontWeight: 600 }}>{kgFmt(w.kg)} kg</span>
                <span className="small muted" style={{ gridRow: "1 / span 2", gridColumn: 2 }}>{fmtDate(w.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className="small muted">{w.note ?? "Tap to edit"}</span>
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => sendRowsToExcel(list.map((w) => [w.date, kgFmt(w.kg), "", w.note ?? ""]), (title, text) => openSheet({ type: "msg", title, text }), "Weight")}>
            Send weights to myself (for Excel)
          </button>
        </>
      )}
    </>
  );
}

function WeightChart({ list, kgFmt }: { list: WeightEntry[]; kgFmt: (v: number) => string }) {
  const { data } = useMojo();
  const first = list[0].date, last = list[list.length - 1].date;
  const bands = bandsIn(buildHistory(data.prescriptions, data.helped), first, last);
  const changes = changesByDate(data.prescriptions).map((c) => c.date).filter((d) => d > first && d <= last);
  const medH = bands.length ? bands.length * MED_ROW + 8 : 0;
  const W = 320, H = 170 + medH, padL = 34, padR = 10, padT = 18 + medH, padB = 22;
  const t0 = parseDate(list[0].date).getTime();
  const t1 = Math.max(parseDate(list[list.length - 1].date).getTime(), t0 + 86400000);
  const lo = Math.floor(Math.min(...list.map((w) => w.kg)) - 2), hi = Math.ceil(Math.max(...list.map((w) => w.kg)) + 2);
  const x = (d: string) => padL + ((parseDate(d).getTime() - t0) / (t1 - t0)) * (W - padL - padR);
  const y = (kg: number) => padT + (1 - (kg - lo) / (hi - lo)) * (H - padT - padB);
  const pts = list.map((w) => `${x(w.date).toFixed(1)},${y(w.kg).toFixed(1)}`).join(" ");
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const dayW = (W - padL - padR) / Math.max(1, (t1 - t0) / 86400000);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Weight from ${kgFmt(list[0].kg)} kg to ${kgFmt(list[list.length - 1].kg)} kg${bands.length ? ", with medications above" : ""}`}>
      {bands.length > 0 && <><MedRows bands={bands} left={x} right={(d) => x(d) + dayW} top={2} /><ChangeLines dates={changes} x={x} top={0} bottom={H - padB} /></>}
      {ticks.map((t) => (<g key={t}><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--divider)" /><text x={0} y={y(t) + 4}>{t}</text></g>))}
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      {list.map((w, i) => (
        <g key={w.id}>
          <circle cx={x(w.date)} cy={y(w.kg)} r={4} fill="var(--card)" stroke="var(--accent)" strokeWidth={2} />
          {list.length <= 12 && <text x={x(w.date)} y={y(w.kg) - 8} textAnchor={i === 0 ? "start" : i === list.length - 1 ? "end" : "middle"}>{kgFmt(w.kg)}</text>}
        </g>
      ))}
      <text x={padL} y={H - 4}>{fmtDate(list[0].date, { month: "short", year: "numeric" })}</text>
      <text x={W - padR} y={H - 4} textAnchor="end">{fmtDate(list[list.length - 1].date, { month: "short", year: "numeric" })}</text>
    </svg>
  );
}
