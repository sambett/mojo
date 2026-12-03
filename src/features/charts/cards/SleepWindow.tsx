import { toMinutes, weekdayLetter } from "../../../domain/dates";
import { lastDates } from "../../../domain/stats";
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
      <OpenFull onOpen={onOpen} />
    </section>
  );
}
