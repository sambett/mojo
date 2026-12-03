/** Evening: doses from 17:00, screen time (if tracked), unusual day, note, and the row for Excel. */
import { isOn } from "../../domain/profile";
import { scheduleOf, sectionOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { UNUSUAL_OPTIONS } from "../../domain/types";
import { useMojo } from "../../state/store";
import { SelectButton } from "../../ui/controls";
import { DoseSlotRow } from "./DoseSlotRow";
import { NoteField } from "./NoteField";
import { useActions } from "./useActions";
import { t } from "../../i18n";

export const MAX_SCREEN_HOURS = 10;

export function EveningBody({ r }: { r: DayRecord }) {
  const a = useActions();
  const { data, openSheet, date, mutateDay } = useMojo();
  const doses = scheduleOf(data.settings).doses.filter((d) => sectionOf(d) === "evening");
  const hours = (n: number) => (n >= MAX_SCREEN_HOURS ? t("10 hours or more") : t(n === 1 ? "{n} hour" : "{n} hours", { n }));
  const screenOpts = Array.from({ length: MAX_SCREEN_HOURS }, (_, i) => ({ value: i + 1, label: hours(i + 1) }));
  return (
    <>
      {doses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
      {isOn(data.settings, "screen") && (
        <div className="col" style={{ gap: 8 }}>
          <span className="lab">{t("Screen time")}</span>
          <SelectButton label="Screen time" placeholder={t("Choose hours")} value={r.screen ? hours(r.screen) : undefined}
            onClick={() => openSheet({ type: "list", title: t("Screen time today"), sub: t("Round to the nearest hour from Digital Wellbeing"), options: screenOpts, value: r.screen, onPick: (v) => a.set((x) => { x.screen = Number(v); }) })} />
          <span className="small muted">{t("From Digital Wellbeing, at night")}</span>
        </div>
      )}
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Unusual day?")}</span>
        <SelectButton label="Unusual day" placeholder={t("None")} value={r.unusual ? t(r.unusual) : undefined}
          onClick={() => openSheet({ type: "list", title: t("Unusual day?"), value: r.unusual ?? "", options: [{ value: "", label: t("None") }, ...UNUSUAL_OPTIONS.map((u) => ({ value: u, label: u }))],
            onPick: (v) => a.set((x) => { if (v === "") delete x.unusual; else x.unusual = v as DayRecord["unusual"]; }) })} />
      </div>
      <div className="col" style={{ gap: 8 }}>
        <label className="lab" htmlFor="note">{t("Note")}</label>
        <NoteField key={date} initial={r.note ?? ""} onChange={(v) => mutateDay(date, (x) => { if (v.trim()) x.note = v; else delete x.note; })} />
      </div>
      <a className="btn ink block" href="#send" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}>{t("See tonight's row")}</a>
    </>
  );
}
