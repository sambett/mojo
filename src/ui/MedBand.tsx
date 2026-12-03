/**
 * Medication bars drawn above a chart, on the chart's own time axis, so a dose change
 * lines up with the mood or weight around it. Render inside an <svg>.
 */
import type { Band } from "../domain/timeline";

export const MED_ROW = 15;

export function MedRows({ bands, left, right, top, minLabel = 34 }: {
  bands: Band[];
  left: (d: string) => number; // x of the start of day d
  right: (d: string) => number; // x of the end of day d
  top: number;
  minLabel?: number;
}) {
  return (
    <g aria-hidden="true">
      {bands.map((b, i) => {
        const y = top + i * MED_ROW;
        return (
          <g key={b.key}>
            {b.parts.map((p, j) => {
              const x1 = left(p.from), x2 = Math.max(x1 + 2, right(p.to));
              const w = x2 - x1;
              const label = j === 0 || w > minLabel * 2 ? `${b.name} ${p.dailyMg}` : `${p.dailyMg}`;
              return (
                <g key={j}>
                  <rect x={x1} y={y} width={w} height={MED_ROW - 3} rx={3} fill="var(--tint)" stroke="var(--accent)" strokeWidth={0.8} />
                  {w > minLabel && <text x={x1 + 3} y={y + 9} style={{ fontSize: 9, fontWeight: 600, fill: "var(--tint-ink)" }}>{label.length * 5 > w ? `${p.dailyMg}` : label}</text>}
                  {/* Long bars (full-screen charts scroll): repeat the name at the right end so it stays visible. */}
                  {w > 400 && <text x={x2 - 4} y={y + 9} textAnchor="end" style={{ fontSize: 9, fontWeight: 600, fill: "var(--tint-ink)" }}>{`${b.name} ${p.dailyMg}`}</text>}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Dashed vertical lines on the days a prescription changed something. */
export function ChangeLines({ dates, x, top, bottom }: { dates: string[]; x: (d: string) => number; top: number; bottom: number }) {
  return (
    <g aria-hidden="true">
      {dates.map((d) => <line key={d} x1={x(d)} x2={x(d)} y1={top} y2={bottom} stroke="var(--accent)" strokeWidth={1.2} strokeDasharray="3 3" opacity={0.8} />)}
    </g>
  );
}
