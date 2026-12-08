import { toMinutes, weekdayLetter } from "../../../domain/dates";
import { lastDates, mean } from "../../../domain/stats";
import { nightHours } from "../../../domain/series";

/** Mean and spread (SD) of clock times over the nights logged, as "23:40 ± 35 min". Times are counted from 20:00 so midnight doesn't split them. */
function clockStat(times: string[]): string {
  if (times.length < 2) return "–";
  const hs = times.map(nightHours);
  const m = mean(hs)!;
  const sd = Math.sqrt(hs.reduce((a, h) => a + (h - m) ** 2, 0) / (hs.length - 1));
  const abs = (m + 20) % 24, hh = Math.floor(abs), mm = Math.round((abs - hh) * 60) % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} ± ${Math.round(sd * 60)} min`;
}
import type { Days } from "./layout";
import { OpenFull } from "./OpenFull";
import { t } from "../../../i18n";

export function SleepWindow({ days, end, onOpen }: { days: Days; end: string; onOpen: () => void }) {
  return (
    <section className="card pad col" style={{ gap: 8 }}>
      <div className="col"><h2>{t("Bed and wake times")}</h2><span className="small muted">{t("Last 7 nights. Bars lining up means a steady rhythm.")}</span></div>
      <div className="between small muted" style={{ paddingLeft: 34 }}><span>20:00</span><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span></div>
      {lastDates(end, 7).map((d) => {
        const r = days[d];
        let bar = null;
        if (r?.bed && r?.wake) {
          const b = toMinutes(r.bed) / 60, w = toMinutes(r.wake) / 60;
          let st = (b < 12 ? b + 24 : b) - 20, en = (w < 12 ? w + 24 : w) - 20;
          if (en < st) en += 24;
          st = Math.max(0, st); en = Math.min(16, en);
          bar = <div style={{ position: "absolute", top: 3, bottom: 3, left: `${(st / 16) * 100}%`, width: `${((en - st) / 16) * 100}%`, borderRadius: 6, background: d === end ? "var(--accent)" : "var(--bar)" }} />;
        }
        return (
          <div key={d} className="row" style={{ gap: 8 }}>
            <span className="small muted" style={{ width: 26 }}>{weekdayLetter(d)}</span>
            <div style={{ position: "relative", flex: 1, height: 18, borderRadius: 9, background: "var(--field)" }}>{bar}</div>
          </div>
        );
      })}
      {(() => {
        const ds = lastDates(end, 7).map((d) => days[d]).filter((r) => r?.bed && r?.wake);
        return ds.length >= 2 && <span className="s13 muted">{t("Bedtime {b} · wake {w}", { b: clockStat(ds.map((r) => r!.bed!)), w: clockStat(ds.map((r) => r!.wake!)) })}</span>;
      })()}
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
