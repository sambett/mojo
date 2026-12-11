/** The frame every chart sits in: title, a short stat on the right, the chart, a legend, and an optional full-screen link. */
import type { ReactNode } from "react";
import { OpenFull } from "../cards/OpenFull";
import { useExpand } from "../viewer/Expandable";

export type LegendItem = [label: string, swatch: ReactNode];
export const sw = (background: string, round = false) => <i className="sw" style={{ background, borderRadius: round ? 999 : 3 }} />;

export function ChartCard({ title, stat, hint, legend, onOpen, children }: {
  title: string; stat?: ReactNode; hint?: string; legend?: LegendItem[]; onOpen?: () => void; children: ReactNode;
}) {
  const { expanded, open } = useExpand();
  const openFull = expanded ? undefined : onOpen ?? open;
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline", gap: 10 }}>
        <h2>{title}</h2>
        {stat != null && <span className="s13 muted" style={{ textAlign: "right" }}>{stat}</span>}
      </div>
      {hint && <span className="small muted">{hint}</span>}
      {children}
      {legend && legend.length > 0 && <div className="legend">{legend.map(([l, s]) => <span key={l}>{s}{l}</span>)}</div>}
      {openFull && <OpenFull onOpen={openFull} />}
    </section>
  );
}
