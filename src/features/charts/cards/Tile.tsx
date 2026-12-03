import { mean } from "../../../domain/stats";
import { OpenFull } from "./OpenFull";
import { t } from "../../../i18n";

export function Tile({ title, vals, max, unit, onOpen, fmt = (v) => v.toFixed(1) + unit }: { title: string; vals: (number | null)[]; max: number; unit: string; fmt?: (v: number) => string; onOpen?: () => void }) {
  const avg = mean(vals.filter((v): v is number => v != null));
  return (
    <section className="card pad col" style={{ gap: 6 }}>
      <span className="s13 muted">{title}</span>
      <span className="num" style={{ fontSize: 24, fontWeight: 600 }}>{avg == null ? "–" : fmt(avg)}</span>
      <span className="small muted">{t("a day, last 7 days")}</span>
      <div className="row" style={{ alignItems: "flex-end", gap: 4, height: 30 }}>
        {vals.map((v, i) => <div key={i} style={{ flex: 1, height: Math.max(3, Math.round(((v ?? 0) / max) * 30)), borderRadius: 3, background: i === 6 ? "var(--accent)" : "var(--bar-off)" }} />)}
      </div>
      {onOpen && <OpenFull onOpen={onOpen} label="Full screen" />}
    </section>
  );
}
