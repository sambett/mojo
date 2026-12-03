/**
 * Number + Minutes/Hours input, reused for daylight, worry time and panic duration.
 * Calls onChange(minutes, unit) for valid input, onChange(null) when cleared; invalid input shows a hint and saves nothing.
 */
import { useState } from "react";
import { parseDuration, showDuration } from "../domain/duration";
import type { DurationUnit } from "../domain/duration";
import { Chip } from "./controls";
import { t } from "../i18n";

export function DurationInput({ id, label, minutes, unit: unit0, maxMin = 16 * 60, onChange, noneChip = false }: {
  id: string;
  label: string;
  minutes: number | undefined;
  unit: DurationUnit | undefined;
  maxMin?: number;
  onChange: (minutes: number | null, unit?: DurationUnit) => void;
  noneChip?: boolean; // show a one-tap "None" (0 minutes)
}) {
  const [unit, setUnit] = useState<DurationUnit>(unit0 ?? "min");
  const [text, setText] = useState(minutes != null && minutes > 0 ? showDuration(minutes, unit0) : "");
  const [bad, setBad] = useState(false);

  const save = (txt: string, u: DurationUnit) => {
    if (!txt.trim()) { setBad(false); onChange(null); return; }
    const min = parseDuration(txt, u, maxMin);
    setBad(min == null);
    if (min != null) onChange(min, u);
  };

  return (
    <div className="col" style={{ gap: 6 }}>
      <label className="lab" htmlFor={id}>{t(label)}</label>
      <div className="row" style={{ gap: 8, alignItems: "stretch" }}>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" value={text} placeholder={unit === "h" ? "1.5" : "30"}
          style={{ width: 90, textAlign: "center" }} aria-invalid={bad}
          onChange={(e) => { setText(e.target.value); save(e.target.value, unit); }} />
        <div className="seg" style={{ flex: 1, gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
          {(["min", "h"] as const).map((u) => (
            <button key={u} aria-pressed={unit === u} onClick={() => { setUnit(u); save(text, u); }}>{t(u === "min" ? "Minutes" : "Hours")}</button>
          ))}
        </div>
        {noneChip && <Chip pressed={minutes === 0} onClick={() => { setText(""); setBad(false); onChange(minutes === 0 ? null : 0); }}>{t("None")}</Chip>}
      </div>
      {bad && <span className="small" style={{ color: "var(--warn)" }}>{t("Type a number like 30 or 1.5 (up to {h} hours).", { h: maxMin / 60 })}</span>}
    </div>
  );
}
