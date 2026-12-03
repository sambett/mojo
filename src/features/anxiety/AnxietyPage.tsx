/** Anxiety page (anxiety profile): the day's panic attacks, avoidance, worry time and stress. Check-ins stay on Today. */
import { useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { ANX_MAX, severityWord } from "../../domain/anxiety";
import type { Panic } from "../../domain/anxiety";
import { showDuration } from "../../domain/duration";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { DurationInput } from "../../ui/DurationInput";
import { DayPicker } from "../shared/DayPicker";
import { StressField } from "../shared/StressField";
import { YesNo } from "../shared/YesNo";
import { PanicForm } from "./PanicForm";
import { takePanicRequest } from "./panicNav";
import { t } from "../../i18n";

export const SEVERE_FROM = 7; // peaks from here are highlighted

export function AnxietyPage() {
  const { data, date, mutateDay } = useMojo();
  const r = data.days[date] ?? {};
  const [form, setForm] = useState<{ edit?: Panic } | null>(() => {
    const req = takePanicRequest();
    if (!req) return null;
    return { edit: req === "new" ? undefined : data.days[date]?.panics?.find((x) => x.id === req) };
  });
  if (form) return <PanicForm key={form.edit?.id ?? "new"} edit={form.edit} onDone={() => setForm(null)} />;

  const panics = r.panics ?? [];
  return (
    <>
      <PageHeader title="Anxiety" />
      <DayPicker />
      <p className="s13 muted">{date === today() ? t("Quick check-ins stay on Today. Here you log panic attacks and the rest of the day.") : fmtDate(date)}</p>
      <section className="card pad col" style={{ gap: 10 }}>
        <div className="between">
          <h2>{t("Panic attacks")}</h2>
          <span className="small muted">{r.anx != null ? t("Highest anxiety: {v}", { v: `${r.anx}/${ANX_MAX}` }) : ""}</span>
        </div>
        {panics.length === 0 && <span className="s13 muted">{t("None logged for this day.")}</span>}
        {panics.map((p) => (
          <button key={p.id} className="panic" onClick={() => setForm({ edit: p })}>
            <span className={p.peak >= SEVERE_FROM ? "sev hi" : "sev"}>{p.peak}</span>
            <span className="col">
              <strong>{p.t} · {t(severityWord(p.peak))}</strong>
              <span className="small muted">
                {[p.min != null ? `${showDuration(p.min, p.unit)} ${t(p.unit === "h" ? "h" : "min")}` : "", p.where ?? "", p.left ? t("left the situation") : ""].filter(Boolean).join(" · ") || t("Tap to add details")}
              </span>
            </span>
            <span className="small muted">{t("Edit")}</span>
          </button>
        ))}
        <button className="btn primary" onClick={() => setForm({})}>{t("Log a panic attack")}</button>
      </section>
      <section className="card pad col" style={{ gap: 14 }}>
        <YesNo label="Avoided something because of anxiety?" value={r.avoided} onChange={(v) => mutateDay(date, (x) => { if (v == null) delete x.avoided; else x.avoided = v; })} />
        <DurationInput key={date} id="worry" label="Time spent worrying today" minutes={r.worryMin} unit={r.worryUnit} noneChip
          onChange={(min, unit) => mutateDay(date, (x) => { if (min == null) { delete x.worryMin; delete x.worryUnit; } else { x.worryMin = min; x.worryUnit = unit; } })} />
        <StressField r={r} />
      </section>
    </>
  );
}
