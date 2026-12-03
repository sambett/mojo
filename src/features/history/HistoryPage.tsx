import { fmtDate, hm } from "../../domain/dates";
import { sleepMinutes } from "../../domain/rules";
import { dayDownUp, isMixed } from "../../domain/mood";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";

export function HistoryPage() {
  const { data, setDate } = useMojo();
  const dates = Object.keys(data.days).sort().reverse();
  const open = (d: string) => { setDate(d); window.location.hash = "today"; };
  return (
    <>
      <PageHeader title="History" note={`${dates.length} ${dates.length === 1 ? "day" : "days"}`} />
      {dates.length === 0 ? (
        <div className="empty">Nothing yet. Days you log on Today show up here. Tap a day to edit it.</div>
      ) : (
        <div className="list">
          {dates.map((d) => {
            const r = data.days[d];
            const sm = sleepMinutes(r);
            const du = dayDownUp(r);
            const bits = [sm != null && `${hm(sm)} sleep`, r.pees != null && `peed ${r.pees}`, !!r.naps?.length && `${r.naps.length} nap${r.naps.length > 1 ? "s" : ""}`, (r.checks?.length ?? 0) > 1 && `${r.checks!.length} mood check-ins`, (r.amStatus === "Missed" || r.pmStatus === "Missed") && "missed dose"].filter(Boolean);
            return (
              <button key={d} className="hist" onClick={() => open(d)}>
                <span style={{ fontWeight: 600 }}>
                  {fmtDate(d, { weekday: "short", day: "numeric", month: "short" })} {d.slice(0, 4)}
                  {r.sent ? <span className="tag ok">sent</span> : <span className="tag">not sent</span>}
                  {r.recalled && <span className="tag">recalled</span>}
                </span>
                <span className="pill" style={{ gridRow: "1 / span 2", gridColumn: 2 }}>{du == null ? "–" : `↓${du.down} ↑${du.up}${isMixed(du) ? " mixed" : ""}`}</span>
                <span className="small muted">{bits.join(" · ") || "Tap to edit"}</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
