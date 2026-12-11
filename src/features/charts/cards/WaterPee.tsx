import { weekdayLetter } from "../../../domain/dates";
import { decimalSep, formatNumber, waterLitres } from "../../../domain/excel";
import type { ChartKind } from "../../../domain/series";
import { lastDates, mean } from "../../../domain/stats";
import { useMojo } from "../../../state/store";
import type { Days } from "./layout";
import { OpenFull } from "./OpenFull";
import { t } from "../../../i18n";

export function WaterPee({ days, end, onOpen }: { days: Days; end: string; onOpen: (k: ChartKind) => void }) {
  const { data } = useMojo();
  const sep = decimalSep(data.settings);
  const d7 = lastDates(end, 7);
  const water = d7.map((d) => (days[d]?.glasses ? waterLitres(days[d].glasses!, data.settings.glassMl) : 0));
  const peeDays = d7.filter((d) => days[d]?.pees != null);
  const wAvg = mean(water.filter((v) => v > 0));
  const pAvg = mean(peeDays.map((d) => days[d].pees!));
  const nAvg = mean(peeDays.map((d) => days[d].nightPees ?? 0));
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="between" style={{ alignItems: "baseline" }}><h2>{t("Water and peeing")}</h2><span className="s13 muted">{t("last 7 days")}</span></div>
      <div className="between s13"><strong>{t("Water")}</strong><span className="muted">{wAvg == null ? "–" : t("avg {l} L a day", { l: formatNumber(wAvg, sep) })}</span></div>
      <svg viewBox="0 0 324 64" width="100%" role="img" aria-label={t("Water in litres, last 7 days")}>
        {water.map((L, i) => { const h = Math.min(64, (L / 3) * 64); return <rect key={i} x={i * 46 + 2} y={64 - h} width={40} height={h} rx={4} fill={i === 6 ? "var(--accent)" : "var(--bar)"} />; })}
      </svg>
      <div className="between s13" style={{ paddingTop: 6, borderTop: "1px solid var(--divider)" }}>
        <strong>{t("Times peed")}</strong><span className="muted">{pAvg == null ? "–" : t("avg {n} a day · {m} at night", { n: pAvg.toFixed(1), m: nAvg!.toFixed(1) })}</span>
      </div>
      <svg viewBox="0 0 324 64" width="100%" role="img" aria-label={t("Times peed per day, darker part at night")}>
        {d7.map((d, i) => {
          const tot = days[d]?.pees ?? 0, night = days[d]?.nightPees ?? 0;
          const dh = Math.min(64, ((tot - night) / 12) * 64), nh = Math.min(64, (night / 12) * 64);
          return (<g key={d}><rect x={i * 46 + 2} y={64 - nh - dh} width={40} height={dh} rx={4} fill="var(--bar-off)" /><rect x={i * 46 + 2} y={64 - nh} width={40} height={nh} fill="var(--muted)" /></g>);
        })}
      </svg>
      <div className="row small muted" style={{ justifyContent: "space-between" }}>{d7.map((d) => <span key={d} style={{ width: 40, textAlign: "center" }}>{weekdayLetter(d)}</span>)}</div>
      <div className="legend">
        <span><i className="sw" style={{ background: "var(--accent)" }} />{t("Today")}</span>
        <span><i className="sw" style={{ background: "var(--bar-off)" }} />{t("Daytime")}</span>
        <span><i className="sw" style={{ background: "var(--muted)" }} />{t("At night")}</span>
      </div>
      <div className="row" style={{ justifyContent: "flex-end", gap: 14 }}><OpenFull onOpen={() => onOpen("water")} label="Water full screen" /><OpenFull onOpen={() => onOpen("pees")} label="Peeing full screen" /></div>
    </section>
  );
}
