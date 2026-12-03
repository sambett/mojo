/** Inputs for the research-based daily signals: energy, anxiety, early signs, stress / win, walk and daylight ranges. */
import { useState } from "react";
import { ANXIETY_MAX, DAYLIGHT_LEVELS, parseDuration, showDuration, ENERGY_MAX, ENERGY_MIN, signsList, STRESS_LEVELS, WALK_LEVELS } from "../../domain/signals";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { t } from "../../i18n";

const ENERGY_WORDS: Record<number, string> = { [-3]: "Very low", [-2]: "Low", [-1]: "A bit low", 0: "Usual", 1: "A bit high", 2: "High", 3: "Very high" };

/** Energy −3..+3 and anxiety 0..10: once a day, inside the mood card. Tap the same value again to clear. */
export function EnergyAnxiety({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const energy = Array.from({ length: ENERGY_MAX - ENERGY_MIN + 1 }, (_, i) => ENERGY_MIN + i);
  return (
    <div className="col" style={{ gap: 12, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
      <div className="col" style={{ gap: 6 }}>
        <div className="between">
          <span style={{ fontWeight: 600 }}>{t("Energy today")}{r.energy != null && <span className="mood-word"> · {t(ENERGY_WORDS[r.energy])}</span>}</span>
          <span className="small muted">{t("compared with your usual")}</span>
        </div>
        <div className="energy7" role="group" aria-label={t("Energy today, −3 to +3")}>
          {energy.map((v) => (
            <button key={v} className="q" aria-pressed={r.energy === v} aria-label={`${v > 0 ? "+" : ""}${v}, ${t(ENERGY_WORDS[v])}`}
              onClick={() => mutateDay(date, (x) => { if (x.energy === v) delete x.energy; else x.energy = v; })}>{v > 0 ? `+${v}` : v}</button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <div className="between">
          <label htmlFor="anx" style={{ fontWeight: 600 }}>{t("Anxiety today")}</label>
          <span className="num" style={{ fontWeight: 600 }}>{r.anx == null ? <span className="small muted">{t("not rated")}</span> : `${r.anx} / ${ANXIETY_MAX}`}</span>
        </div>
        <input id="anx" type="range" min={0} max={ANXIETY_MAX} step={1} value={r.anx ?? 0} className={r.anx == null ? "range unset" : "range"}
          aria-valuetext={r.anx == null ? t("not rated") : `${r.anx} / ${ANXIETY_MAX}`}
          onChange={(e) => mutateDay(date, (x) => { x.anx = Number(e.target.value); })} />
        <div className="between small muted"><span>{t("0 calm")}</span><span>{t("5 a lot")}</span><span>{t("10 worst")}</span></div>
        {r.anx != null && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { delete x.anx; })}>{t("Clear")}</button>}
      </div>
    </div>
  );
}

/**
 * Early signs: your own yes/no list (Settings › My early signs). Once you tap one, the others you see are saved as "no",
 * so Excel gets Y / N instead of blanks. "None today" marks them all no.
 */
export function EarlySigns({ r }: { r: DayRecord }) {
  const { data, date, mutateDay } = useMojo();
  const shown = signsList(data.settings.signs).filter((s) => s.on);
  const reviewed = !!r.signs;
  const toggle = (id: string) => mutateDay(date, (x) => {
    const next = { ...(x.signs ?? {}) };
    shown.forEach((s) => { if (next[s.id] === undefined) next[s.id] = false; });
    next[id] = !next[id];
    x.signs = next;
  });
  const none = () => mutateDay(date, (x) => { const next = { ...(x.signs ?? {}) }; shown.forEach((s) => { next[s.id] = false; }); x.signs = next; });
  const allNo = reviewed && shown.every((s) => r.signs?.[s.id] === false);
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="between">
        <span className="lab">{t("Early signs today")}</span>
        <a className="link" href="#settings" style={{ fontSize: 12 }}>{t("Edit list")}</a>
      </div>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        {shown.map((s) => <Chip key={s.id} check pressed={r.signs?.[s.id] === true} onClick={() => toggle(s.id)}>{t(s.label)}</Chip>)}
        <Chip pressed={allNo} onClick={none}>{t("None today")}</Chip>
      </div>
      <span className="small muted">{reviewed ? t("Saved. The first four go to Excel as Y / N.") : t("Tap what you noticed today, or None today.")}</span>
      {reviewed && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { delete x.signs; })}>{t("Clear")}</button>}
    </div>
  );
}

/** Negative stress and positive "wins" are kept apart: research links them to different directions. */
export function StressWin({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Stress or conflict today")}</span>
        <div className="seg" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
          {STRESS_LEVELS.map((l, i) => <button key={l} aria-pressed={r.stress === i} onClick={() => mutateDay(date, (x) => { if (x.stress === i) delete x.stress; else x.stress = i; })}>{t(l)}</button>)}
        </div>
      </div>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t("Exciting win or big new project?")}</span>
        <div className="row">
          <Chip pressed={r.win === true} onClick={() => mutateDay(date, (x) => { if (x.win === true) delete x.win; else x.win = true; })}>{t("Yes")}</Chip>
          <Chip pressed={r.win === false} onClick={() => mutateDay(date, (x) => { if (x.win === false) delete x.win; else x.win = false; })}>{t("No")}</Chip>
        </div>
      </div>
    </div>
  );
}

/** Walk and daylight as minute ranges; Excel's "Walk?" still gets Y / N. */
export function WalkDaylight({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const walkLvl = r.walkLvl ?? (r.walk === "N" ? 0 : undefined);
  return (
    <div className="col" style={{ gap: 12, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Walk or exercise today")}</span>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {WALK_LEVELS.map((l, i) => (
            <Chip key={l} pressed={walkLvl === i} onClick={() => mutateDay(date, (x) => {
              if (x.walkLvl === i) { delete x.walkLvl; delete x.walk; } else { x.walkLvl = i; x.walk = i > 0 ? "Y" : "N"; }
            })}>{t(l)}</Chip>
          ))}
        </div>
      </div>
      <DaylightField key={date} r={r} />
    </div>
  );
}

/**
 * Daylight outdoors: type a number, pick minutes or hours ("30" min, "1.5" h). Saved as minutes; Excel gets hours.
 * "None" is one tap. Invalid input is not saved and shows a hint instead.
 */
function DaylightField({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const legacy = r.dayMin == null && r.dayLvl != null ? DAYLIGHT_LEVELS[r.dayLvl] : null;
  const [unit, setUnit] = useState<"min" | "h">(r.dayUnit ?? "min");
  const [text, setText] = useState(r.dayMin != null && r.dayMin > 0 ? showDuration(r.dayMin, r.dayUnit) : "");
  const [bad, setBad] = useState(false);

  const save = (txt: string, u: "min" | "h") => {
    if (!txt.trim()) { setBad(false); mutateDay(date, (x) => { delete x.dayMin; delete x.dayUnit; delete x.dayLvl; delete x.dayAM; }); return; }
    const min = parseDuration(txt, u);
    setBad(min == null);
    if (min == null) return;
    mutateDay(date, (x) => { x.dayMin = min; x.dayUnit = u; delete x.dayLvl; if (min === 0) delete x.dayAM; });
  };
  const none = () => { setText(""); setBad(false); mutateDay(date, (x) => { if (x.dayMin === 0) { delete x.dayMin; delete x.dayUnit; } else { x.dayMin = 0; delete x.dayAM; } delete x.dayLvl; }); };

  return (
    <div className="col" style={{ gap: 6 }}>
      <label className="lab" htmlFor="daylight">{t("Daylight outdoors")}</label>
      <div className="row" style={{ gap: 8, alignItems: "stretch" }}>
        <input id="daylight" type="text" inputMode="decimal" autoComplete="off" value={text} placeholder={unit === "h" ? "1.5" : "30"}
          style={{ width: 90, textAlign: "center" }} aria-invalid={bad}
          onChange={(e) => { setText(e.target.value); save(e.target.value, unit); }} />
        <div className="seg" style={{ flex: 1, gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
          {(["min", "h"] as const).map((u) => (
            <button key={u} aria-pressed={unit === u} onClick={() => { setUnit(u); save(text, u); }}>{t(u === "min" ? "Minutes" : "Hours")}</button>
          ))}
        </div>
        <Chip pressed={r.dayMin === 0} onClick={none}>{t("None")}</Chip>
      </div>
      {bad && <span className="small" style={{ color: "var(--warn)" }}>{t("Type a number like 30 or 1.5 (up to 16 hours).")}</span>}
      {legacy && <span className="small muted">{t("Logged earlier as: {v}", { v: t(legacy) })}</span>}
      {(r.dayMin ?? 0) > 0 && (
        <Chip check pressed={!!r.dayAM} onClick={() => mutateDay(date, (x) => { x.dayAM = !x.dayAM; })}>{t("Some of it before noon")}</Chip>
      )}
      <span className="small muted">{(r.dayMin ?? 0) > 0 ? t("Excel gets {h} hours.", { h: +((r.dayMin ?? 0) / 60).toFixed(2) }) + " " : ""}{t("Morning light helps keep your body clock steady.")}</span>
    </div>
  );
}

/** Short words for summaries and the Send page. */
export const energyWord = (v: number) => ENERGY_WORDS[v];
