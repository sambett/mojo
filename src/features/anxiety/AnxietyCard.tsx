/**
 * "Anxiety now" on Today (anxiety profile): one tap on 0..10 logs a check-in.
 * Taps within 2 hours edit the same check-in; later taps start a new one. Panic attacks are logged from here too.
 */
import { useState } from "react";
import { nowHM, today } from "../../domain/dates";
import { ANX_MAX, severityWord, syncAnxiety } from "../../domain/anxiety";
import type { AnxCheck } from "../../domain/anxiety";
import { checkToEdit } from "../../domain/checkins";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { CheckInList } from "../shared/CheckInList";
import { openPanicForm } from "./panicNav";
import { t } from "../../i18n";

const LEVELS = Array.from({ length: ANX_MAX + 1 }, (_, i) => i);

export function AnxietyCard({ r }: { r: DayRecord }) {
  const { date, mutateDay, openSheet } = useMojo();
  const [forceNew, setForceNew] = useState(false);
  const isToday = date === today();
  const now = nowHM();
  const checks = r.anxChecks ?? [];
  const editIdx = forceNew ? -1 : isToday ? checkToEdit(checks, now) : checks.length - 1;
  const current: AnxCheck | null = editIdx >= 0 ? checks[editIdx] : null;
  const shown = current?.v ?? (!checks.length && r.anx != null ? r.anx : undefined);

  const tap = (v: number) => {
    setForceNew(false);
    mutateDay(date, (x) => {
      const list: AnxCheck[] = x.anxChecks ? [...x.anxChecks] : [];
      if (!list.length && x.anx != null) list.push({ t: isToday ? now : "12:00", v: x.anx }); // an older single rating becomes the first check-in
      const idx = forceNew ? -1 : isToday ? checkToEdit(list, now) : list.length - 1;
      if (idx >= 0) list[idx] = { ...list[idx], v };
      else list.push({ t: isToday ? now : "12:00", v });
      x.anxChecks = list;
      syncAnxiety(x);
    }, `${t("Anxiety")} ${v} · ${t(severityWord(v))}`);
  };
  const remove = (i: number) => openSheet({
    type: "confirm", title: t("Remove the {time} check-in", { time: checks[i].t }), text: `${checks[i].v} / ${ANX_MAX}`, confirmLabel: t("Remove"), danger: true,
    onConfirm: () => mutateDay(date, (x) => { x.anxChecks = (x.anxChecks ?? []).filter((_, j) => j !== i); syncAnxiety(x); }, t("Check-in removed")),
  });
  const editTime = (i: number) => openSheet({
    type: "time", title: t("Check-in time"), value: checks[i].t,
    onSave: (tm) => mutateDay(date, (x) => { if (x.anxChecks?.[i]) x.anxChecks[i] = { ...x.anxChecks[i], t: tm }; syncAnxiety(x); }),
  });

  return (
    <section id="anxiety-card" className="card pad col" style={{ gap: 12, scrollMarginTop: 12 }} aria-label={t("Anxiety check-in")}>
      <div className="between">
        <h2>{t(isToday ? "Anxiety now" : "Anxiety that day")}</h2>
        <span className="small muted">{current ? t("editing {time}", { time: current.t }) : isToday ? t("one tap = one check-in") : ""}</span>
      </div>
      <span style={{ fontWeight: 600 }}>{t("How anxious, 0 to 10")}{shown != null && shown > 0 && <span className="mood-word"> · {t(severityWord(shown))}</span>}</span>
      <div className="anx11" role="group" aria-label={t("How anxious, 0 to 10")}>
        {LEVELS.map((v) => <button key={v} className="q" aria-pressed={shown === v} aria-label={`${v}, ${t(severityWord(v))}`} onClick={() => tap(v)}>{v}</button>)}
      </div>
      <div className="between small muted"><span>{t("0 calm")}</span><span>{t("4–6 moderate")}</span><span>{t("10 extreme")}</span></div>
      <CheckInList items={checks.map((c) => ({ t: c.t, text: `${c.v}/${ANX_MAX}` }))} editIdx={editIdx} isToday={isToday}
        canStartNew={!!current} forceNew={forceNew} onEditTime={editTime} onRemove={remove} onNew={() => setForceNew(true)} />
      <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
        <button className="btn" onClick={() => openPanicForm()}>{t("Log a panic attack")}</button>
        {(r.panics?.length ?? 0) > 0 && <span className="small muted">{t(r.panics!.length === 1 ? "{n} panic attack logged" : "{n} panic attacks logged", { n: r.panics!.length })}</span>}
      </div>
      <a className="link" href="#anxiety" style={{ alignSelf: "flex-start" }}>{t("More about anxiety →")}</a>
    </section>
  );
}
