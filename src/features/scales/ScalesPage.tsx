/** Weekly questionnaires (ASRM, PHQ-9, GAD-7): fill in, see the trend, take the scores to the appointment. */
import { useState } from "react";
import { diffDays, fmtDate, parseDate, today } from "../../domain/dates";
import { scalesFor } from "../../domain/profile";
import { band, dueScales, latest, nextDue, SCALES, total, urgentAnswer } from "../../domain/scales";
import type { ScaleId, ScaleResult } from "../../domain/types";
import { useMojo } from "../../state/store";
import { PageHeader, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { lang, t } from "../../i18n";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Opens a questionnaire from anywhere (e.g. the reminder on Today): #scales then the form. */
export const openScale = (id: ScaleId) => { sessionStorage.setItem("mojo.openScale", id); window.location.hash = "scales"; };

export function ScalesPage() {
  const { data, openSheet, updateData, updateSettings } = useMojo();
  const [filling, setFilling] = useState<{ id: ScaleId; edit?: ScaleResult } | null>(() => {
    const id = sessionStorage.getItem("mojo.openScale") as ScaleId | null;
    sessionStorage.removeItem("mojo.openScale");
    return id && SCALES[id] ? { id } : null;
  });
  if (filling) return <ScaleForm id={filling.id} edit={filling.edit} onDone={() => setFilling(null)} />;

  const t0 = today();
  const due = dueScales(data.scales, data.settings, t0);
  const appt = data.settings.nextAppt;
  const remove = (r: ScaleResult) => openSheet({
    type: "confirm", title: `Delete this ${r.scale}?`, text: `Score ${r.total} on ${fmtDate(r.date, { day: "numeric", month: "short", year: "numeric" })}.`, confirmLabel: t("Delete"), danger: true,
    onConfirm: () => updateData((d) => { d.scales = d.scales.filter((x) => x.id !== r.id); }),
  });

  return (
    <>
      <PageHeader title={t("Weekly check")} />
      <p className="s13 muted">{t("Short validated questionnaires, once a week and before each appointment. Your daily log stays a single tap.")}</p>
      <section className="card pad col" style={{ gap: 8 }}>
        <span className="lab">{t("Next psychiatrist appointment")}</span>
        <SelectButton label={`Next appointment, now ${appt || "not set"}`} placeholder={t("Set a date")} icon={<Icon.cal />}
          value={appt ? `${fmtDate(appt, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}${appt >= t0 ? ` · in ${diffDays(t0, appt)} days` : " · passed"}` : undefined}
          onClick={() => openSheet({ type: "calendar", title: t("Next appointment"), value: appt || t0, future: true, onPick: (d) => updateSettings({ nextAppt: d }) })} />
        <span className="small muted">{t("Mojo asks for all three questionnaires in the 3 days before it, and reminds you to back up.")}</span>
        {appt && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => updateSettings({ nextAppt: "" })}>{t("Clear date")}</button>}
      </section>
      {scalesFor(data.settings).map((id) => {
        const def = SCALES[id];
        const l = latest(data.scales, id);
        const list = data.scales.filter((r) => r.scale === id).sort((a, b) => (a.date < b.date ? -1 : 1));
        const isDue = due.ids.includes(id);
        return (
          <section key={id} className="card pad col" style={{ gap: 10 }}>
            <div className="between">
              <div className="col"><h2>{def.name}</h2><span className="small muted">{t(def.about)}</span></div>
              {isDue && <span className="tag">{t("due")}</span>}
            </div>
            {l ? (
              <div className="between">
                <div className="col">
                  <span className="num" style={{ fontSize: 24, fontWeight: 600 }}>{l.total}<span className="s13 muted"> / {def.max}</span></span>
                  <span className="small muted">{t(band(id, l.total))} · {fmtDate(l.date, { day: "numeric", month: "short" })}</span>
                </div>
                <span className="small muted">{isDue ? t("Fill in again now") : `${t("Next:")} ${fmtDate(nextDue(data.scales, id)!, { day: "numeric", month: "short" })}`}</span>
              </div>
            ) : <span className="s13 muted">{t("Not filled in yet.")}</span>}
            {list.length > 1 && <Trend list={list} max={def.max} flagAt={def.flagAt} />}
            <button className={isDue ? "btn primary" : "btn"} onClick={() => setFilling({ id })}>{t("Fill in {name}", { name: id })}</button>
            {list.length > 0 && (
              <div className="checks">
                {[...list].reverse().slice(0, 8).map((r) => (
                  <span key={r.id} className="row" style={{ gap: 2 }}>
                    <button className="chip" onClick={() => setFilling({ id, edit: r })}>{fmtDate(r.date, { day: "numeric", month: "short" })} · {r.total}</button>
                    <button className="link" aria-label={`Delete the ${r.scale} of ${r.date}`} onClick={() => remove(r)}>×</button>
                  </span>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <p className="small muted">{t("Questionnaires help you and your psychiatrist see change over time. They don't make a diagnosis.")}</p>
    </>
  );
}

function Trend({ list, max, flagAt }: { list: ScaleResult[]; max: number; flagAt: number }) {
  const W = 320, H = 70, pad = 6;
  const t0 = parseDate(list[0].date).getTime(), t1 = Math.max(parseDate(list[list.length - 1].date).getTime(), t0 + 86400000);
  const x = (d: string) => pad + ((parseDate(d).getTime() - t0) / (t1 - t0)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - v / max) * (H - 2 * pad);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t("Scores over time")}>
      <line x1={0} x2={W} y1={y(flagAt)} y2={y(flagAt)} stroke="var(--warn)" strokeDasharray="4 4" opacity={0.6} />
      <polyline points={list.map((r) => `${x(r.date)},${y(r.total)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth={2} />
      {list.map((r) => <circle key={r.id} cx={x(r.date)} cy={y(r.total)} r={3.5} fill={r.total >= flagAt ? "var(--warn)" : "var(--accent)"} />)}
    </svg>
  );
}

function ScaleForm({ id, edit, onDone }: { id: ScaleId; edit?: ScaleResult; onDone: () => void }) {
  const { updateData, openSheet } = useMojo();
  const def = SCALES[id];
  const [answers, setAnswers] = useState<(number | undefined)[]>(() => edit?.answers ?? new Array(def.questions.length).fill(undefined));
  const [date] = useState(edit?.date ?? today());
  const done = answers.every((a) => a !== undefined);
  const score = total(answers.map((a) => a ?? 0));
  const save = () => {
    if (!done) return openSheet({ type: "msg", title: t("A few questions left"), text: t("Answer every question to get a score.") });
    const res: ScaleResult = { id: edit?.id ?? uid(), date, scale: id, answers: answers as number[], total: score };
    updateData((d) => { d.scales = [...d.scales.filter((x) => x.id !== res.id), res]; });
    onDone();
    const urgent = urgentAnswer(res);
    openSheet({
      type: "msg", title: `${id}: ${score} · ${t(band(id, score))}`,
      text: urgent
        ? t("You said you've had thoughts of being better off dead or of hurting yourself. Please tell your psychiatrist soon, or someone you trust today. If you feel in danger, call 112 (emergency, Europe) or the free Telefonseelsorge line 0800 111 0 111 (Germany, day and night).")
        : t(score >= def.flagAt ? "This score is worth mentioning to your psychiatrist. It's saved with today's date." : "Saved with today's date. It's in your backup too."),
    });
  };
  return (
    <>
      <header className="between">
        <button className="iconbtn" onClick={onDone} aria-label={t("Back")}><Icon.left /></button>
        <span className="small muted">{answers.filter((a) => a !== undefined).length} of {def.questions.length}</span>
      </header>
      <h1>{def.name}</h1>
      <p className="s13 muted">{t(id === "ASRM" ? "Think about the past week, compared with how you usually are. Pick the sentence that fits best." : "Think about the past 2 weeks. How often have you been bothered by this?")}{lang() !== "en" ? " " + t("The questions stay in English, in their validated wording.") : ""}</p>
      {def.questions.map((q, i) => (
        <section key={i} className="card pad col" style={{ gap: 8 }}>
          <strong>{i + 1}. {q.text}</strong>
          {q.options.map((o, v) => (
            <button key={v} className="qopt" aria-pressed={answers[i] === v} onClick={() => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))}>
              <b className="num">{v}</b><span>{o}</span>
            </button>
          ))}
        </section>
      ))}
      <section className="card pad between">
        <span>{t("Score")}{" "}<strong className="num">{done ? score : "–"}</strong> / {def.max}</span>
        <span className="small muted">{done ? t(band(id, score)) : t("answer all to see")}</span>
      </section>
      <div className="grid2">
        <button className="btn" onClick={onDone}>{t("Cancel")}</button>
        <button className="btn primary" onClick={save}>{t("Save")}</button>
      </div>
    </>
  );
}
