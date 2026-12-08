import { fmtDate, hm } from "../../domain/dates";
import { sleepMinutes } from "../../domain/rules";
import { dayLC, isMixedLC } from "../../domain/mood";
import { isOn } from "../../domain/profile";
import { scheduleOf, doseLog, isDue } from "../../domain/schedule";
import type { DayRecord, Settings } from "../../domain/types";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { t } from "../../i18n";

/** The pill on the right: mood when tracked, otherwise the day's highest anxiety. */
function pillText(r: DayRecord, s: Settings): string {
  if (isOn(s, "mood")) { const lc = dayLC(r); return lc == null ? "–" : `↓${lc.down} ↑${lc.up}${isMixedLC(lc) ? " " + t("mixed") : ""}`; }
  return r.anx == null ? "–" : `${t("Anxiety")} ${r.anx}`;
}

function dayBits(r: DayRecord, s: Settings): string[] {
  const sm = sleepMinutes(r);
  const missed = scheduleOf(s).doses.some((d) => isDue(r, d) && doseLog(r, d.id).st === "Missed");
  return [
    sm != null && t("{h} sleep", { h: hm(sm) }),
    isOn(s, "fluids") && r.pees != null && t("peed {n}", { n: r.pees }),
    isOn(s, "naps") && !!r.naps?.length && t(r.naps.length > 1 ? "{n} naps" : "{n} nap", { n: r.naps.length }),
    isOn(s, "anxiety") && r.anxAvg != null && `${t("anxiety")} ${r.anxAvg}–${r.anx ?? r.anxAvg}`,
    !!r.prn?.length && t("{n} as-needed", { n: r.prn.length }),
    isOn(s, "anxiety") && !!r.panics?.length && t(r.panics.length === 1 ? "{n} panic attack logged" : "{n} panic attacks logged", { n: r.panics.length }),
    missed && t("missed dose"),
  ].filter((x): x is string => !!x);
}

export function HistoryPage() {
  const { data, setDate } = useMojo();
  const dates = Object.keys(data.days).sort().reverse();
  const open = (d: string) => { setDate(d); window.location.hash = "today"; };
  return (
    <>
      <PageHeader title={t("History")} note={`${dates.length} ${dates.length === 1 ? "day" : "days"}`} />
      {dates.length === 0 ? (
        <div className="empty">{t("Nothing yet. Days you log on Today show up here. Tap a day to edit it.")}</div>
      ) : (
        <div className="list">
          {dates.map((d) => {
            const r = data.days[d];
            const bits = dayBits(r, data.settings);
            return (
              <button key={d} className="hist" onClick={() => open(d)}>
                <span style={{ fontWeight: 600 }}>
                  {fmtDate(d, { weekday: "short", day: "numeric", month: "short" })} {d.slice(0, 4)}
                  {r.sent ? <span className="tag ok">{t("sent")}</span> : <span className="tag">{t("not sent")}</span>}
                  {r.recalled && <span className="tag">{t("recalled")}</span>}
                </span>
                <span className="pill" style={{ gridRow: "1 / span 2", gridColumn: 2 }}>{pillText(r, data.settings)}</span>
                <span className="small muted">{bits.join(" · ") || t("Tap to edit")}</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
