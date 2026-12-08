/**
 * A labelled row of level buttons (0..n). Tap the chosen level again to clear it (back to "not logged").
 * Used for life chart levels, irritability, 0–3 items and 0–10 anxiety.
 */
import { t } from "../../i18n";

export function LevelRow({ label, hint, levels, value, onChange, word, tone, cols }: {
  label: string; hint?: string; levels: (string | number)[]; value: number | undefined; onChange: (v: number | null) => void;
  word?: (v: number) => string; tone?: "down" | "up"; cols?: number;
}) {
  const n = levels.length;
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="between" style={{ alignItems: "baseline" }}>
        <span style={{ fontWeight: 600 }}>{t(label)}{value != null && word && <span className={`mood-word ${tone ?? ""}`}> · {t(word(value))}</span>}</span>
        {hint && <span className="small muted" style={{ textAlign: "right" }}>{t(hint)}</span>}
      </div>
      <div className={`levels ${tone ?? ""}`} role="group" aria-label={t(label)} style={{ gridTemplateColumns: `repeat(${cols ?? n},minmax(0,1fr))` }}>
        {levels.map((l, i) => (
          <button key={i} className="q" aria-pressed={value === i} aria-label={`${t(label)}: ${word ? t(word(i)) : l}`} onClick={() => onChange(value === i ? null : i)}>{l}</button>
        ))}
      </div>
    </div>
  );
}

/** A compact 0..3 row for symptom lists: label on the left, four small buttons on the right. */
export function MiniLevels({ label, value, onChange }: { label: string; value: number | undefined; onChange: (v: number | null) => void }) {
  return (
    <div className="between" style={{ minHeight: 44 }}>
      <span className="s13" style={{ fontWeight: 600, flex: 1 }}>{t(label)}</span>
      <div className="mini4" role="group" aria-label={t(label)}>
        {[0, 1, 2, 3].map((v) => <button key={v} className="q" aria-pressed={value === v} onClick={() => onChange(value === v ? null : v)}>{v}</button>)}
      </div>
    </div>
  );
}
