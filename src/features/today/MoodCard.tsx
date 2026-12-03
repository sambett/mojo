/**
 * Mood check-in: one tap on "Down" or "Up" logs how you feel now.
 * Taps within 2 hours edit the same check-in; later taps start a new one, so a day can hold several.
 */
import { useState } from "react";
import { nowHM, today } from "../../domain/dates";
import { checkToEdit, dayDownUp, isMixed, MOOD_LEVELS, syncMood } from "../../domain/mood";
import type { DayRecord, MoodCheck } from "../../domain/types";
import { useMojo } from "../../state/store";
import { EnergyAnxiety } from "./SignalInputs";
import { t } from "../../i18n";

type Side = "down" | "up";

export function MoodCard({ r }: { r: DayRecord }) {
  const { date, mutateDay, openSheet } = useMojo();
  const [forceNew, setForceNew] = useState(false);
  const isToday = date === today();
  const now = nowHM();
  const checks = r.checks ?? [];
  // Past days: always edit the last check-in (or start one). Today: edit the recent one, else start a new one.
  const editIdx = forceNew ? -1 : isToday ? checkToEdit(checks, now) : checks.length - 1;
  const current: MoodCheck | null = editIdx >= 0 ? checks[editIdx] : null;
  const legacy = !checks.length && r.mood != null ? dayDownUp(r) : null;
  const shown = current ?? (legacy ? { t: "", ...legacy } : null);
  const du = dayDownUp(r);

  const tap = (side: Side, v: number) => {
    setForceNew(false);
    mutateDay(date, (x) => {
      const list: MoodCheck[] = x.checks ? [...x.checks] : [];
      // An older day with only the −5..+5 mood becomes its first check-in.
      if (!list.length && x.mood != null) {
        const old = dayDownUp(x)!;
        list.push({ t: isToday ? now : "12:00", down: old.down, up: old.up });
      }
      const idx = forceNew ? -1 : isToday ? checkToEdit(list, now) : list.length - 1;
      if (idx >= 0) list[idx] = { ...list[idx], [side]: v };
      else list.push({ t: isToday ? now : "12:00", down: 0, up: 0, [side]: v });
      x.checks = list;
      syncMood(x);
    }, `${t("Mood")} ${t(side)} ${v} · ${isToday ? now : t("saved")}`);
  };

  const removeCheck = (i: number) => openSheet({
    type: "confirm", title: `Remove the ${checks[i].t} check-in?`, text: `Down ${checks[i].down} · up ${checks[i].up}`, confirmLabel: t("Remove"), danger: true,
    onConfirm: () => mutateDay(date, (x) => { x.checks = (x.checks ?? []).filter((_, j) => j !== i); syncMood(x); }, t("Check-in removed")),
  });

  const editTime = (i: number) => openSheet({
    type: "time", title: t("Check-in time"), value: checks[i].t,
    onSave: (t) => mutateDay(date, (x) => { if (x.checks?.[i]) x.checks[i] = { ...x.checks[i], t }; syncMood(x); }),
  });

  const row = (side: Side) => (
    <div className="col" style={{ gap: 6 }}>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t(side === "down" ? "Down" : "Up")}{shown && shown[side] > 0 && <span className={`mood-word ${side}`}> · {t(MOOD_LEVELS[shown[side]])}</span>}</span>
        <span className="small muted">{t(side === "down" ? "low, flat, hopeless" : "high, wired, racing, irritable")}</span>
      </div>
      <div className={`mood6 ${side}`} role="group" aria-label={t(side === "down" ? "How down, 0 to 5" : "How up, 0 to 5")}>
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <button key={v} className="q" aria-pressed={shown?.[side] === v} aria-label={`${side} ${v}, ${MOOD_LEVELS[v]}`} onClick={() => tap(side, v)}>{v}</button>
        ))}
      </div>
    </div>
  );

  return (
    <section id="mood-card" className="card pad col" style={{ gap: 12, scrollMarginTop: 12 }} aria-label={t("Mood check-in")}>
      <div className="between">
        <h2>{t(isToday ? "Mood now" : "Mood that day")}</h2>
        <span className="small muted">{current ? t("editing {time}", { time: current.t }) : isToday ? t("one tap = one check-in") : ""}</span>
      </div>
      {row("down")}
      {row("up")}
      <div className="between small muted"><span>{t("0 none")}</span><span>{t("2 mild")}</span><span>{t("3 moderate")}</span><span>{t("5 severe")}</span></div>
      {isMixed(du) && <span className="s13" style={{ color: "var(--warn)", fontWeight: 600 }}>{t("Down and up together today: a mixed day. Worth mentioning to your psychiatrist.")}</span>}
      {checks.length > 0 && (
        <div className="col" style={{ gap: 6, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
          <span className="small muted">{t(isToday ? "Check-ins today · tap the time to change it, × to remove" : "Check-ins this day · tap the time to change it, × to remove")}</span>
          <div className="checks">
            {checks.map((c, i) => (
              <span key={i} className="row" style={{ gap: 2 }}>
                <button className="chip" aria-pressed={i === editIdx} onClick={() => editTime(i)}>{c.t} · ↓{c.down} ↑{c.up}</button>
                <button className="link" aria-label={`Remove the ${c.t} check-in`} onClick={() => removeCheck(i)}>×</button>
              </span>
            ))}
          </div>
          {isToday && current && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => setForceNew(true)}>{t("+ New check-in now")}</button>}
          {forceNew && <span className="small muted">{t("Your next tap starts a new check-in.")}</span>}
        </div>
      )}
      <EnergyAnxiety r={r} />
    </section>
  );
}
