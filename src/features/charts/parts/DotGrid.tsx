/** A small table: one row per item, one column per day of the last week, with a mark in each cell. */
import type { ReactNode } from "react";
import { weekdayLetter } from "../../../domain/dates";

export interface DotRow { key: string; label: string; cells: ReactNode[] }

export const Dot = ({ color, size = 14, ring = false, title }: { color: string; size?: number; ring?: boolean; title?: string }) => (
  <span title={title} style={{ width: size, height: size, borderRadius: 999, ...(ring ? { border: `2px solid ${color}` } : { background: color }) }} />
);
export const Empty = ({ title }: { title?: string }) => <span title={title} style={{ width: 6, height: 6, borderRadius: 999, background: "var(--border)" }} />;

export function DotGrid({ dates, rows, labelW = 96 }: { dates: string[]; rows: DotRow[]; labelW?: number }) {
  const cols = { flex: 1, display: "grid", gridTemplateColumns: `repeat(${dates.length},minmax(0,1fr))`, gap: 6, justifyItems: "center", alignItems: "center" } as const;
  return (
    <div className="col" style={{ gap: 8 }}>
      {rows.map((r) => (
        <div key={r.key} className="row" style={{ gap: 10, minHeight: 18 }}>
          <span title={r.label} style={{ width: labelW, fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
          <div style={cols}>{r.cells.map((c, i) => <span key={dates[i]} style={{ display: "flex" }}>{c}</span>)}</div>
        </div>
      ))}
      <div className="row small muted" style={{ gap: 10 }}>
        <span style={{ width: labelW }} />
        <div style={cols}>{dates.map((d) => <span key={d}>{weekdayLetter(d)}</span>)}</div>
      </div>
    </div>
  );
}
