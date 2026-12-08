/** Daily rhythm (social rhythm anchors): three clock times. Bed and wake come from the sleep diary on Today. */
import { nowHM, today } from "../../domain/dates";
import { ANCHORS } from "../../domain/bipolar";
import type { Anchors } from "../../domain/bipolar";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

export function RhythmField({ r }: { r: DayRecord }) {
  const { date, mutateDay, openSheet } = useMojo();
  const set = (k: keyof Anchors, v: string | null) => mutateDay(date, (x) => {
    const a = { ...(x.anchors ?? {}) };
    if (v == null) delete a[k]; else a[k] = v;
    if (Object.keys(a).length) x.anchors = a; else delete x.anchors;
  });
  return (
    <section className="card pad col" style={{ gap: 10 }}>
      <div className="col"><h2>{t("Daily rhythm")}</h2><span className="small muted">{t("Roughly when these happened. Bed and wake times come from Today.")}</span></div>
      {ANCHORS.map(([k, label]) => {
        const v = r.anchors?.[k];
        return (
          <div key={k} className="between" style={{ minHeight: 48 }}>
            <span style={{ fontWeight: 600 }}>{t(label)}</span>
            <div className="row" style={{ gap: 6 }}>
              {!v && date === today() && <button className="chip" onClick={() => set(k, nowHM())}>{t("Now")}</button>}
              <button className="chip" aria-pressed={!!v} onClick={() => openSheet({ type: "time", title: t(label), value: v ?? nowHM(), onSave: (tm) => set(k, tm), onClear: v ? () => set(k, null) : undefined })}>{v ?? t("Set time")}</button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
