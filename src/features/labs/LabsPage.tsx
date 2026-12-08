/**
 * Blood tests (lithium or valproate level, kidney, thyroid, calcium...): date, test, the value exactly as on the lab sheet,
 * hours after the last dose, and the next date your doctor set. Mojo shows them as typed: no reference ranges, no colours.
 */
import { useState } from "react";
import { addDays, diffDays, fmtDate, today } from "../../domain/dates";
import type { LabEntry } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip, PageHeader } from "../../ui/controls";
import { t } from "../../i18n";

const TESTS = ["Lithium level", "Valproate level", "Creatinine / eGFR", "TSH (thyroid)", "Calcium", "Liver tests", "Blood count", "Glucose / HbA1c", "Lipids"];
const uid = () => "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const blank = (): LabEntry => ({ id: uid(), date: today(), test: "", value: "" });

export function LabsPage() {
  const { data, updateData, openSheet } = useMojo();
  const [e, setE] = useState<LabEntry | null>(null);
  const list = [...(data.labs ?? [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.test < b.test ? -1 : 1));
  const set = (p: Partial<LabEntry>) => setE((x) => (x ? { ...x, ...p } : x));
  const save = () => {
    if (!e?.test.trim() || !e.value.trim()) return openSheet({ type: "msg", title: t("Test and value"), text: t("Pick or type the test, and type the value with its unit as on the sheet, e.g. 0.7 mmol/L.") });
    const clean: LabEntry = { ...e, test: e.test.trim(), value: e.value.trim(), note: e.note?.trim() || undefined };
    updateData((d) => { d.labs = [...(d.labs ?? []).filter((x) => x.id !== clean.id), clean]; });
    setE(null);
  };
  const del = (id: string) => openSheet({ type: "confirm", danger: true, confirmLabel: t("Delete"), title: t("Delete this test?"),
    onConfirm: () => { updateData((d) => { d.labs = (d.labs ?? []).filter((x) => x.id !== id); }); setE(null); } });
  const next = list.map((l) => l.next).filter((d): d is string => !!d && d >= today()).sort()[0];
  const last = (name: string) => list.find((l) => l.test === name);

  return (
    <>
      <PageHeader title={t("Blood tests")} />
      <p className="s13 muted">{t("Values exactly as on the lab sheet, for you and your doctor. Mojo doesn't judge them.")}</p>
      {next && <div className="banner"><span className="s13"><strong>{t("Next test {date}", { date: fmtDate(next, { weekday: "short", day: "numeric", month: "short" }) })}</strong> · {t("in {n} days", { n: diffDays(today(), next) })}</span></div>}
      {!e && <button className="btn primary block" onClick={() => setE(blank())}>{t("Add a blood test")}</button>}
      {e && (
        <section className="card pad col editing" style={{ gap: 12 }}>
          <div className="between"><span style={{ fontWeight: 600 }}>{t("Date")}</span>
            <button className="chip" onClick={() => openSheet({ type: "calendar", value: e.date, onPick: (d) => set({ date: d }) })}>{fmtDate(e.date, { day: "numeric", month: "short", year: "numeric" })}</button></div>
          <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            {TESTS.map((x) => <Chip key={x} pressed={e.test === x} onClick={() => set({ test: x })}>{t(x)}</Chip>)}
          </div>
          <input type="text" aria-label={t("Test")} placeholder={t("Test")} value={e.test} maxLength={40} onChange={(ev) => set({ test: ev.target.value })} />
          <input type="text" aria-label={t("Value with unit")} placeholder={t("Value with unit, e.g. 0.7 mmol/L")} value={e.value} maxLength={30} onChange={(ev) => set({ value: ev.target.value })} />
          <div className="grid2">
            <input type="number" inputMode="numeric" aria-label={t("Hours after last dose")} placeholder={t("Hours after last dose")} value={e.hoursPostDose ?? ""} min={0} max={72}
              onChange={(ev) => set({ hoursPostDose: ev.target.value === "" ? undefined : Number(ev.target.value) })} />
            <button className="chip" onClick={() => openSheet({ type: "calendar", future: true, title: t("Next test"), value: e.next ?? addDays(e.date, 90), onPick: (d) => set({ next: d }) })}>
              {e.next ? t("Next {date}", { date: fmtDate(e.next, { day: "numeric", month: "short" }) }) : t("Next test date")}</button>
          </div>
          <input type="text" aria-label={t("Note")} placeholder={t("Note (optional)")} value={e.note ?? ""} maxLength={80} onChange={(ev) => set({ note: ev.target.value })} />
          <div className="grid2">
            {list.some((x) => x.id === e.id) ? <button className="btn" onClick={() => del(e.id)}>{t("Delete")}</button> : <button className="btn" onClick={() => setE(null)}>{t("Cancel")}</button>}
            <button className="btn primary" onClick={save}>{t("Save")}</button>
          </div>
        </section>
      )}
      {["Lithium level", "Valproate level"].map((n) => last(n)).filter(Boolean).map((l) => (
        <div key={l!.id} className="s13 muted">{t("Last {test}: {value} on {date}", { test: t(l!.test).toLowerCase(), value: l!.value, date: fmtDate(l!.date, { day: "numeric", month: "short" }) })}</div>
      ))}
      {list.length === 0 ? <div className="empty">{t("No blood tests yet.")}</div> : (
        <div className="list">
          {list.map((l) => (
            <button key={l.id} className="hist" onClick={() => setE(l)}>
              <span className="col"><strong>{t(l.test)}</strong><span className="small muted">{fmtDate(l.date, { day: "numeric", month: "short", year: "numeric" })}{l.hoursPostDose != null ? ` · ${t("{h} h after dose", { h: l.hoursPostDose })}` : ""}{l.note ? ` · ${l.note}` : ""}</span></span>
              <span className="num" style={{ fontWeight: 600 }}>{l.value}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
