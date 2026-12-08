/** Morning: bedtime and wake time, night wake-ups, sleep quality, and the doses scheduled before 11:00. */
import { hm } from "../../domain/dates";
import { scheduleOf, sectionOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { DoseSlotRow } from "./DoseSlotRow";
import { TimeBox } from "./TimeBox";
import { useActions } from "./useActions";
import { t } from "../../i18n";

export function MorningBody({ r, past, sm }: { r: DayRecord; past: boolean; sm: number | null }) {
  const a = useActions();
  const { data } = useMojo();
  const doses = scheduleOf(data.settings).doses.filter((d) => sectionOf(d) === "morning");
  return (
    <>
      <div className="grid2">
        <TimeBox label="Went to bed" value={r.bed} showNow={false} onNow={a.bedNow} onEdit={() => a.editTime("bed", "Went to bed at")} />
        <TimeBox label="Woke up" value={r.wake} showNow={!r.wake && !past} onNow={a.wakeNow} onEdit={() => a.editTime("wake", "Woke up at")} />
      </div>
      <p className="small muted" style={{ marginTop: -6 }}>{t(r.bed ? "Bedtime from last night's \"Going to bed\" tap. Edit it if you fell asleep much later." : "Tomorrow, tap \"Going to bed now\" at the end of Evening, so you don't have to remember it here.")}</p>
      <div className="between">
        <div className="col"><span style={{ fontWeight: 600 }}>{t("Woke up in the night")}</span><span className="small muted">{sm == null ? t("Sleep not complete yet") : t("{h} of sleep", { h: hm(sm) })}</span></div>
        <div className="row">
          <button className="round" onClick={() => a.bump("wakeups", -1)} aria-label={t("One less")}>−</button>
          <span className="num" style={{ minWidth: 22, textAlign: "center", fontSize: 22, fontWeight: 600 }}>{r.wakeups ?? 0}</span>
          <button className="round plus" onClick={() => a.bump("wakeups", 1)} aria-label={t("One more")}>+</button>
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span style={{ fontWeight: 600 }}>{t("Sleep quality")}</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 8 }}>
          {[1, 2, 3, 4, 5].map((q) => (
            <button key={q} className="q" aria-pressed={r.quality === q} onClick={() => a.set((x) => { if (x.quality === q) delete x.quality; else x.quality = q; })}>{q}</button>
          ))}
        </div>
        <div className="between small muted"><span>{t("Poor")}</span><span>{t("Great")}</span></div>
      </div>
      {doses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
    </>
  );
}
