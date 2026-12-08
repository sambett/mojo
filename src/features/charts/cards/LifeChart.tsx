/**
 * Life chart (the psychiatrist's standard bipolar view): one bar per day, up above the line and down below,
 * on the four levels of how much it got in the way. Mixed days (both) are hatched. Medications sit on top with a
 * dashed line at each change. Thin rows underneath line up with the same days: irritability, sped-up items,
 * unusual experiences, early signs, period, and events. Nothing is scored or flagged.
 */
import { activationCount, LC_MAX } from "../../../domain/bipolar";
import { diffDays, fmtDate } from "../../../domain/dates";
import { buildHistory } from "../../../domain/medications";
import { dayLC, isMixedLC } from "../../../domain/mood";
import { isOn } from "../../../domain/profile";
import { bandsIn, changesByDate } from "../../../domain/timeline";
import { useMojo } from "../../../state/store";
import { ChangeLines, MED_ROW, MedRows } from "../../../ui/MedBand";
import { t } from "../../../i18n";
import { barW, W, type Days } from "./layout";
import { OpenFull } from "./OpenFull";

const LABEL_W = 0;
const UNIT = 13, ROW = 17;

export function LifeChart({ dates, days, onOpen }: { dates: string[]; days: Days; onOpen: () => void }) {
  const { data } = useMojo();
  const s = data.settings;
  const { gap, bw } = barW(dates.length);
  const lc = dates.map((d) => dayLC(days[d]));
  const got = lc.filter((x) => x != null).length;
  const mixed = lc.filter(isMixedLC).length;
  const bands = bandsIn(buildHistory(data.prescriptions, data.helped), dates[0], dates[dates.length - 1]);
  const idx = (d: string) => Math.max(0, Math.min(dates.length - 1, diffDays(dates[0], d)));
  const left = (d: string) => LABEL_W + idx(d) * (bw + gap), right = (d: string) => left(d) + bw;
  const changes = changesByDate(data.prescriptions).map((c) => c.date).filter((d) => d > dates[0] && d <= dates[dates.length - 1]);
  const medH = bands.length ? bands.length * MED_ROW + 8 : 0;
  const mid = medH + LC_MAX * UNIT + 4;
  const chartBottom = mid + LC_MAX * UNIT + 4;
  const x = (i: number) => LABEL_W + i * (bw + gap);
  const cx = (i: number) => x(i) + bw / 2;

  type Row = { key: string; label: string; cell: (i: number) => JSX.Element | null };
  const r = (i: number) => days[dates[i]];
  const rows: Row[] = [
    { key: "irr", label: t("Irritable"), cell: (i) => { const v = r(i)?.irrit; return v == null ? null : v === 0 ? <circle cx={cx(i)} cy={0} r={1.5} fill="var(--bar-off)" /> : <circle cx={cx(i)} cy={0} r={1.5 + v * 1.4} fill="var(--high)" />; } },
    { key: "act", label: t("Sped up"), cell: (i) => { const n = activationCount(r(i)); return r(i)?.act ? (n ? <text x={cx(i)} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--ink)">{n}</text> : <circle cx={cx(i)} cy={0} r={1.5} fill="var(--bar-off)" />) : null; } },
    { key: "ue", label: t("Unusual exp."), cell: (i) => (r(i)?.unusualExp ? <rect x={cx(i) - 4} y={-4} width={8} height={8} transform={`rotate(45 ${cx(i)} 0)`} fill="var(--ink)" /> : null) },
    { key: "signs", label: t("Early signs"), cell: (i) => { const n = Object.values(r(i)?.signs ?? {}).filter(Boolean).length; return n ? <text x={cx(i)} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--accent)">{n}</text> : null; } },
    ...(isOn(s, "period") ? [{ key: "period", label: t("Period"), cell: (i: number) => (r(i)?.period ? <rect x={x(i) - gap / 2} y={-3} width={bw + gap} height={6} fill="var(--high)" opacity={0.5} /> : null) }] : []),
    { key: "ev", label: t("Events"), cell: (i) => {
      const d = r(i); if (!d) return null;
      const sym = [d.stress ? "▲" : "", d.win ? "★" : "", d.unusual ? "✈" : ""].filter(Boolean).join("");
      return sym ? <text x={cx(i)} y={4} textAnchor="middle" fontSize={sym.length > 1 ? 7 : 10} fill="var(--muted)">{sym}</text> : null;
    } },
  ];
  const rowsTop = chartBottom + 10;
  const total = rowsTop + rows.length * ROW + 2;
  const hatch = "lc-hatch";

  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline" }}><h2>{t("Life chart")}</h2>
        <span className="s13 muted">{got ? t("{n} days rated", { n: got }) + (mixed ? ` · ${t("{n} mixed", { n: mixed })}` : "") : t("not logged yet")}</span></div>
      <span className="small muted">{t("Up above the line, down below. Bar height = how much it got in the way: mild, low-moderate, high-moderate, severe.")}</span>
      <div className="row" style={{ alignItems: "stretch", gap: 6 }}>
        <svg viewBox={`0 0 ${W} ${total}`} width="100%" role="img" aria-label={t("Life chart: daily up and down, with medications and daily marks")}>
          <defs>
            <pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" fill="var(--warn)" /><line x1="0" y1="0" x2="0" y2="4" stroke="var(--card)" strokeWidth="1.6" />
            </pattern>
          </defs>
          <MedRows bands={bands} left={left} right={right} top={0} />
          <ChangeLines dates={changes} x={left} top={0} bottom={chartBottom} />
          {[1, 2, 3, 4].map((l) => <g key={l}>
            <line x1="0" x2={W} y1={mid - l * UNIT} y2={mid - l * UNIT} stroke="var(--divider)" strokeDasharray="2 4" />
            <line x1="0" x2={W} y1={mid + l * UNIT} y2={mid + l * UNIT} stroke="var(--divider)" strokeDasharray="2 4" />
          </g>)}
          <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--border)" strokeWidth={1.5} />
          {lc.map((v, i) => {
            if (!v) return null;
            if (!v.down && !v.up) return <rect key={i} x={x(i)} y={mid - 1.5} width={bw} height={3} rx={1.5} fill="var(--muted)" />;
            const m = isMixedLC(v);
            return <g key={i}>
              {v.up > 0 && <rect x={x(i)} y={mid - v.up * UNIT} width={bw} height={v.up * UNIT - 1} rx={Math.min(3, bw / 3)} fill={m ? `url(#${hatch})` : "var(--high)"} />}
              {v.down > 0 && <rect x={x(i)} y={mid + 1} width={bw} height={v.down * UNIT - 1} rx={Math.min(3, bw / 3)} fill={m ? `url(#${hatch})` : "var(--low)"} />}
              <title>{fmtDate(dates[i], { day: "numeric", month: "short" })}: ↓{v.down} ↑{v.up}</title>
            </g>;
          })}
          {rows.map((row, k) => {
            const yy = rowsTop + k * ROW + ROW / 2;
            return <g key={row.key} transform={`translate(0 ${yy})`}>
              <line x1="0" x2={W} y1={0} y2={0} stroke="var(--divider)" strokeOpacity={0.6} />
              {dates.map((_, i) => <g key={i}>{row.cell(i)}</g>)}
            </g>;
          })}
        </svg>
        <div style={{ position: "relative", width: 74, flexShrink: 0 }} className="small muted">
          {bands.length > 0 && <span style={{ position: "absolute", top: `${(medH / 2 / total) * 100}%`, transform: "translateY(-50%)" }}>{t("Meds")}</span>}
          <span style={{ position: "absolute", top: `${((mid - 2 * UNIT) / total) * 100}%`, transform: "translateY(-50%)", color: "var(--high)", fontWeight: 600 }}>{t("Up")}</span>
          <span style={{ position: "absolute", top: `${((mid + 2 * UNIT) / total) * 100}%`, transform: "translateY(-50%)", color: "var(--low)", fontWeight: 600 }}>{t("Down")}</span>
          {rows.map((row, k) => <span key={row.key} style={{ position: "absolute", top: `${((rowsTop + k * ROW + ROW / 2) / total) * 100}%`, transform: "translateY(-50%)", whiteSpace: "nowrap", fontSize: 11 }}>{row.label}</span>)}
        </div>
      </div>
      <div className="between small muted" style={{ paddingRight: 80 }}><span>{fmtDate(dates[0], { day: "numeric", month: "short" })}</span><span>{t("Today")}</span></div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--high)" }} />{t("Up")}</span>
        <span><i className="sw" style={{ background: "var(--low)" }} />{t("Down")}</span>
        <span><i className="sw" style={{ background: `repeating-linear-gradient(45deg,var(--warn) 0 2px,var(--card) 2px 3px)` }} />{t("Both (mixed)")}</span>
        {bands.length > 0 && <span><i style={{ width: 14, borderTop: "2px dashed var(--accent)" }} />{t("Medication change")}</span>}
        <span>▲ {t("stress")} · ★ {t("win")} · ✈ {t("unusual day")} · ◆ {t("unusual experiences")}</span>
      </div>
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
