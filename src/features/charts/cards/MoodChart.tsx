import { diffDays } from "../../../domain/dates";
import { dayDownUp, isMixed } from "../../../domain/mood";
import { buildHistory } from "../../../domain/medications";
import { bandsIn, changesByDate } from "../../../domain/timeline";
import { mean } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import { ChangeLines, MED_ROW, MedRows } from "../../../ui/MedBand";
import { barW, W, type Days } from "./layout";
import { OpenFull } from "./OpenFull";
import { t } from "../../../i18n";

export function MoodChart({ dates, days, onOpen }: { dates: string[]; days: Days; onOpen: () => void }) {
  const { data } = useMojo();
  const { gap, bw } = barW(dates.length);
  const du = dates.map((d) => dayDownUp(days[d]));
  const got = du.filter((x): x is NonNullable<typeof x> => x != null);
  const avgDown = mean(got.map((x) => x.down)), avgUp = mean(got.map((x) => x.up));
  const mixed = du.filter(isMixed).length;
  const bands = bandsIn(buildHistory(data.prescriptions, data.helped), dates[0], dates[dates.length - 1]);
  const idx = (d: string) => Math.max(0, Math.min(dates.length - 1, diffDays(dates[0], d)));
  const left = (d: string) => idx(d) * (bw + gap), right = (d: string) => idx(d) * (bw + gap) + bw;
  const changes = changesByDate(data.prescriptions).map((c) => c.date).filter((d) => d > dates[0] && d <= dates[dates.length - 1]);
  const medH = bands.length ? bands.length * MED_ROW + 6 : 0;
  const mid = medH + 62, unit = 11;
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between"><h2>{t("Mood")}</h2><span className="s13 muted">{got.length ? `${t("avg")} ↓${avgDown!.toFixed(1)} ↑${avgUp!.toFixed(1)}${mixed ? ` · ${mixed} ${t("mixed")}` : ""}` : t("not logged yet")}</span></div>
      <svg viewBox={`0 0 ${W} ${medH + 124}`} width="100%" role="img" aria-label={t("Medications, then daily mood: up above the line, down below")}>
        <MedRows bands={bands} left={left} right={right} top={0} />
        <ChangeLines dates={changes} x={left} top={0} bottom={medH + 124} />
        <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--border)" />
        {dates.map((d, i) => {
          const x = du[i];
          if (!x) return null;
          const xx = i * (bw + gap);
          if (!x.down && !x.up) return <rect key={d} x={xx} y={mid - 2} width={bw} height={4} rx={2} fill="var(--muted)" />;
          return (
            <g key={d}>
              {x.up > 0 && <rect x={xx} y={mid - x.up * unit} width={bw} height={x.up * unit} rx={2} fill="var(--high)" />}
              {x.down > 0 && <rect x={xx} y={mid} width={bw} height={x.down * unit} rx={2} fill="var(--low)" />}
              {isMixed(x) && <circle cx={xx + bw / 2} cy={mid} r={Math.min(4, bw / 2)} fill="var(--warn)" stroke="var(--card)" />}
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--high)" }} />{t("Up")}</span>
        <span><i className="sw" style={{ background: "var(--low)" }} />{t("Down")}</span>
        <span><i className="sw" style={{ borderRadius: 999, background: "var(--warn)" }} />{t("Mixed")}</span>
        {bands.length > 0 && <span><i style={{ width: 14, borderTop: "2px dashed var(--accent)" }} />{t("Medication change")}</span>}
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
