import { useState } from "react";
import { fmtDate, parseDate, today } from "../../domain/dates";
import { buildHistory, currentMeds, gaps, medKey, prescriptionRows, sortedRx } from "../../domain/medications";
import type { MedHistory } from "../../domain/medications";
import type { Helped, Prescription, RxItem, RxTime } from "../../domain/types";
import { RX_TIMES } from "../../domain/types";
import { sendRowsToExcel } from "../../platform/excelShare";
import { useMojo } from "../../state/store";
import { Chip, PageHeader, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { t } from "../../i18n";

const HELPED: Helped[] = ["Yes", "A bit", "No", "Too early"];
const helpedColor = (h?: Helped) => (h === "Yes" ? "var(--accent)" : h === "A bit" ? "var(--bar)" : h === "No" ? "var(--warn)" : "var(--bar-off)");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function MedicationsPage() {
  const { data } = useMojo();
  const [editing, setEditing] = useState<Prescription | null>(null);
  if (editing) return <PrescriptionEditor initial={editing} onDone={() => setEditing(null)} />;

  const history = buildHistory(data.prescriptions, data.helped);
  const now = currentMeds(data.prescriptions);
  const list = sortedRx(data.prescriptions).reverse();
  const newRx = (): Prescription => {
    const last = list[0];
    return { id: uid(), date: today(), doctor: last?.doctor, items: last && !last.stopAll ? structuredClone(last.items) : [{ med: "", dose: 0, times: ["Morning"] }] };
  };
  return (
    <>
      <PageHeader title={t("Medications")} />
      <p className="s13 muted">{t("Add each prescription as it was written. Mojo works out when each medication started, changed and stopped.")}</p>
      <NowCard now={now} />
      {history.length > 0 && <HistoryChart history={history} />}
      {history.length > 0 && <MedNotesCard history={history} />}
      <button className="btn primary block" style={{ minHeight: 52, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => setEditing(newRx())}>
        <Icon.plus /> {t("Add prescription")}
      </button>
      {list.length === 0 ? (
        <div className="empty">{t("No prescriptions yet. Start with the oldest or the newest, the order doesn't matter. If you stopped all medication for a while, add a prescription with \"Stopped all medication\" on that date.")}</div>
      ) : (
        <div className="col" style={{ gap: 8 }}>
          <h2 style={{ marginTop: 6 }}>{t("Prescriptions")}</h2>
          <div className="list">
            {list.map((p) => (
              <button key={p.id} className="hist" onClick={() => setEditing(structuredClone(p))}>
                <span style={{ fontWeight: 600 }}>{fmtDate(p.date, { day: "numeric", month: "short", year: "numeric" })}{p.doctor ? ` · ${p.doctor}` : ""}</span>
                <span className="small muted" style={{ gridColumn: "1 / span 2" }}>
                  {p.stopAll ? t("Stopped all medication") : p.items.filter((i) => i.med.trim()).map((i) => `${i.med} ${i.dose || "?"} mg (${i.times.map((x) => t(x)).join(", ") || t("no time")})`).join(" · ")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {history.length > 0 && <SendCard history={history} />}
    </>
  );
}

function NowCard({ now }: { now: ReturnType<typeof currentMeds> }) {
  const { data, openSheet, updateData } = useMojo();
  const askHelped = (name: string) => openSheet({
    type: "list", title: t("Did {name} help?", { name }), value: data.helped[medKey(name)],
    options: HELPED.map((h) => ({ value: h, label: h })),
    onPick: (v) => updateData((d) => { d.helped[medKey(name)] = v as Helped; }),
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <h2>{t("What I take now")}</h2>
      {now.length === 0 ? <span className="s13 muted">{t("Nothing, according to the newest prescription.")}</span> : now.map((m) => (
        <div key={m.name} className="between" style={{ paddingTop: 8, borderTop: "1px solid var(--divider)" }}>
          <div className="col"><span style={{ fontWeight: 600 }}>{m.name} · {m.dailyMg} mg a day</span><span className="small muted">{m.schedule}</span></div>
          <button className="chip" onClick={() => askHelped(m.name)} aria-label={`Did ${m.name} help`}>{t(data.helped[medKey(m.name)] ?? "Helped?")}</button>
        </div>
      ))}
    </section>
  );
}

/** One row per medication across the years; dose changes inside the bar; colour = did it help. */
function HistoryChart({ history }: { history: MedHistory[] }) {
  const { data, openSheet, updateData } = useMojo();
  const rx = sortedRx(data.prescriptions);
  const start = parseDate(rx[0].date.slice(0, 4) + "-01-01").getTime();
  const end = parseDate(today()).getTime() + 86400000 * 15;
  const W = 320, LABEL = 0, rowH = 40, top = 22;
  const x = (d: string | null) => LABEL + ((parseDate(d ?? today()).getTime() - start) / (end - start)) * (W - LABEL);
  const years: number[] = [];
  for (let y = new Date(start).getFullYear(); y <= new Date(end).getFullYear(); y++) years.push(y);
  const H = top + history.length * rowH + 8;
  const askHelped = (h: MedHistory) => openSheet({
    type: "list", title: t("Did {name} help?", { name: h.name }), value: h.helped,
    options: HELPED.map((v) => ({ value: v, label: v })),
    onPick: (v) => updateData((d) => { d.helped[h.key] = v as Helped; }),
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>{t("History")}</h2><span className="small muted">{t("Each bar is one medication. Numbers are mg a day. Tap a name to say if it helped.")}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t("Medication history over the years")}>
        {years.map((y) => {
          const xx = x(`${y}-01-01`);
          return xx >= 0 && xx <= W ? (<g key={y}><line x1={xx} x2={xx} y1={12} y2={H} stroke="var(--divider)" /><text x={xx + 3} y={10}>{y}</text></g>) : null;
        })}
        {gaps(data.prescriptions).map((g, i) => (
          <g key={i}>
            <rect x={x(g.from)} y={top - 4} width={Math.max(2, x(g.to) - x(g.from))} height={H - top} fill="var(--field)" stroke="var(--border)" strokeDasharray="3 3" />
            {x(g.to) - x(g.from) > 60 && <text x={(x(g.from) + x(g.to)) / 2} y={H - 6} textAnchor="middle">{t("no medication")}</text>}
          </g>
        ))}
        {rx.map((p) => <circle key={p.id} cx={x(p.date)} cy={16} r={2.5} fill="var(--muted)" />)}
        {history.map((h, i) => {
          const y = top + i * rowH;
          return (
            <g key={h.key}>
              <text x={2} y={y + 10} style={{ fill: "var(--ink)", fontWeight: 600 }}>{h.name}{h.current ? "" : " (stopped)"}</text>
              {h.segments.map((s, j) => {
                const x1 = x(s.from), x2 = Math.max(x1 + 3, x(s.to));
                return (
                  <g key={j}>
                    <rect x={x1} y={y + 15} width={x2 - x1} height={16} rx={4} fill={helpedColor(h.helped)} stroke="var(--card)" strokeWidth={1} />
                    {x2 - x1 > 26 && <text x={x1 + 4} y={y + 27} style={{ fill: h.helped === "Yes" || h.helped === "No" ? "var(--on-accent)" : "var(--ink)", fontSize: 10, fontWeight: 600 }}>{s.dailyMg}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        {history.map((h) => <button key={h.key} className="chip" onClick={() => askHelped(h)}>{h.name}: {t(h.helped ?? "helped?")}</button>)}
      </div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--accent)" }} />{t("Helped")}</span>
        <span><i className="sw" style={{ background: "var(--bar)" }} />{t("A bit")}</span>
        <span><i className="sw" style={{ background: "var(--warn)" }} />{t("Didn't help")}</span>
        <span><i className="sw" style={{ background: "var(--bar-off)" }} />{t("Not rated")}</span>
        <span><i className="sw" style={{ borderRadius: 999, background: "var(--muted)" }} />{t("Prescription")}</span>
      </div>
    </section>
  );
}

/** Side effects and why each medication was stopped: what the psychiatrist most needs when choosing the next one. */
function MedNotesCard({ history }: { history: MedHistory[] }) {
  const { data, updateData } = useMojo();
  const save = (key: string, field: "sideEffects" | "whyStopped", v: string) => updateData((d) => {
    const n = { ...(d.medNotes[key] ?? {}) };
    if (v.trim()) n[field] = v.trim(); else delete n[field];
    if (Object.keys(n).length) d.medNotes[key] = n; else delete d.medNotes[key];
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>{t("Side effects and why stopped")}</h2><span className="small muted">{t("e.g. \"weight gain, +6 kg in 4 months\", \"tremor\", \"stopped: rash\". Saved when you leave the field.")}</span></div>
      {[...history].reverse().map((h) => {
        const n = data.medNotes[h.key] ?? {};
        return (
          <div key={h.key + (n.sideEffects ?? "") + (n.whyStopped ?? "")} className="col" style={{ gap: 6, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
            <strong>{h.name}{h.current ? "" : " (stopped)"}</strong>
            <input type="text" defaultValue={n.sideEffects ?? ""} placeholder={t("Side effects")} aria-label={`${h.name} side effects`} onBlur={(e) => e.target.value.trim() !== (n.sideEffects ?? "") && save(h.key, "sideEffects", e.target.value)} />
            {!h.current && <input type="text" defaultValue={n.whyStopped ?? ""} placeholder={t("Why it was stopped")} aria-label={`Why ${h.name} was stopped`} onBlur={(e) => e.target.value.trim() !== (n.whyStopped ?? "") && save(h.key, "whyStopped", e.target.value)} />}
          </div>
        );
      })}
    </section>
  );
}

function SendCard({ history }: { history: MedHistory[] }) {
  const { openSheet, data } = useMojo();
  const msg = (title: string, text: string) => openSheet({ type: "msg", title, text });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <h2>{t("To Excel")}</h2>
      <p className="s13 muted">{t("Sends one row per period (same dose and schedule) for the Prescriptions sheet: medication, dose, when, food, start, stop, why stopped, did it help, side effects, doctor.")}</p>
      <button className="btn" onClick={() => sendRowsToExcel(prescriptionRows(history, data.medNotes), msg, "Prescriptions")}>{t("Send prescriptions to myself")}</button>
    </section>
  );
}

function PrescriptionEditor({ initial, onDone }: { initial: Prescription; onDone: () => void }) {
  const { data, updateData, openSheet } = useMojo();
  const [p, setP] = useState<Prescription>(initial);
  const exists = data.prescriptions.some((x) => x.id === p.id);
  const doctors = Array.from(new Set(data.prescriptions.map((x) => x.doctor).filter(Boolean))) as string[];
  const meds = Array.from(new Set(data.prescriptions.flatMap((x) => x.items.map((i) => i.med.trim())).filter(Boolean)));
  const setItem = (i: number, patch: Partial<RxItem>) => setP({ ...p, items: p.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const toggleTime = (i: number, rt: RxTime) => {
    const cur = p.items[i].times;
    setItem(i, { times: cur.includes(rt) ? cur.filter((x) => x !== rt) : RX_TIMES.filter((x) => x === rt || cur.includes(x)) });
  };
  const save = () => {
    const items = p.items.filter((i) => i.med.trim());
    if (!p.stopAll && !items.length) return openSheet({ type: "msg", title: t("Add a medication"), text: "Type at least one medication name, or switch on \"Stopped all medication\"." });
    const clean: Prescription = { ...p, doctor: p.doctor?.trim() || undefined, note: p.note?.trim() || undefined, items: p.stopAll ? [] : items.map((i) => ({ ...i, med: i.med.trim() })) };
    updateData((d) => { d.prescriptions = [...d.prescriptions.filter((x) => x.id !== clean.id), clean]; });
    onDone();
  };
  const remove = () => openSheet({
    type: "confirm", title: t("Delete this prescription?"), text: t("The medication history updates right away. This can't be undone."), confirmLabel: t("Delete"), danger: true,
    onConfirm: () => { updateData((d) => { d.prescriptions = d.prescriptions.filter((x) => x.id !== p.id); }); onDone(); },
  });

  return (
    <>
      <header className="between">
        <button className="iconbtn" onClick={onDone} aria-label={t("Back to Medications")}><Icon.left /></button>
        {exists && <button className="iconbtn" onClick={remove} aria-label={t("Delete this prescription")}><Icon.trash /></button>}
      </header>
      <h1>{t(exists ? "Edit prescription" : "New prescription")}</h1>
      <section className="card pad col" style={{ gap: 14 }}>
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Date on the prescription")}</span>
          <SelectButton label={`Prescription date, now ${p.date}`} placeholder="" icon={<Icon.cal />} value={fmtDate(p.date, { day: "numeric", month: "long", year: "numeric" })}
            onClick={() => openSheet({ type: "calendar", title: t("Date on the prescription"), value: p.date, onPick: (d) => setP((x) => ({ ...x, date: d })) })} />
        </div>
        <div className="col" style={{ gap: 6 }}>
          <label className="lab" htmlFor="doctor">{t("Doctor")}</label>
          <input id="doctor" type="text" list="doctors" value={p.doctor ?? ""} placeholder={t("Name (optional)")} onChange={(e) => setP({ ...p, doctor: e.target.value })} />
          <datalist id="doctors">{doctors.map((d) => <option key={d} value={d} />)}</datalist>
        </div>
        <div><Chip check pressed={!!p.stopAll} onClick={() => setP({ ...p, stopAll: !p.stopAll })}>{t("Stopped all medication on this date")}</Chip></div>
      </section>

      {!p.stopAll && (
        <>
          {p.items.map((it, i) => (
            <section key={i} className="card pad col" style={{ gap: 12 }}>
              <div className="between">
                <strong>Medication {i + 1}</strong>
                {p.items.length > 1 && <button className="link" onClick={() => setP({ ...p, items: p.items.filter((_, j) => j !== i) })}>{t("Remove")}</button>}
              </div>
              <input type="text" list="meds" value={it.med} placeholder={t("Name, e.g. Lamictal")} aria-label={`Medication ${i + 1} name`} onChange={(e) => setItem(i, { med: e.target.value })} />
              <div className="row">
                <input type="number" inputMode="decimal" min={0} value={it.dose || ""} placeholder={t("Dose")} aria-label={`Medication ${i + 1} dose in mg`} style={{ flex: 1 }}
                  onChange={(e) => setItem(i, { dose: Number(e.target.value.replace(",", ".")) || 0 })} />
                <span className="muted" style={{ fontWeight: 600 }}>{t("mg each time")}</span>
              </div>
              <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
                {RX_TIMES.map((rt) => <Chip key={rt} pressed={it.times.includes(rt)} onClick={() => toggleTime(i, rt)}>{t(rt)}</Chip>)}
              </div>
              <span className="small muted">
                {it.dose && it.times.filter((t) => ["Morning", "Noon", "Evening", "Night"].includes(t)).length > 1
                  ? `${it.dose} mg × ${it.times.filter((t) => ["Morning", "Noon", "Evening", "Night"].includes(t)).length} = ${it.dose * it.times.filter((t) => ["Morning", "Noon", "Evening", "Night"].includes(t)).length} mg a day`
                  : t("Different dose morning and evening? Add the same medication twice.")}
              </span>
            </section>
          ))}
          <datalist id="meds">{meds.map((m) => <option key={m} value={m} />)}</datalist>
          <button className="btn dashed block" style={{ textAlign: "center" }} onClick={() => setP({ ...p, items: [...p.items, { med: "", dose: 0, times: ["Morning"] }] })}>{t("+ Add a medication")}</button>
        </>
      )}

      <section className="card pad col" style={{ gap: 6 }}>
        <label className="lab" htmlFor="rxnote">{t("Note")}</label>
        <textarea id="rxnote" rows={2} value={p.note ?? ""} placeholder={t("Optional, e.g. why the dose changed")} onChange={(e) => setP({ ...p, note: e.target.value })} />
      </section>
      <div className="grid2">
        <button className="btn" onClick={onDone}>{t("Cancel")}</button>
        <button className="btn primary" onClick={save}>{t("Save")}</button>
      </div>
      {!exists && <p className="small muted">{t("New prescriptions start as a copy of the newest one, so a dose change is just editing one number.")}</p>}
    </>
  );
}
