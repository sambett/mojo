/**
 * Evening, the last thing before sleep: evening doses, energy and anxiety for the whole day, a reminder to rate the mood,
 * screen time, unusual day, period, note. "Going to bed now" sits at the top so it's easy to find as the last tap of the night.
 * Energy and the mood link show with the bipolar profile, anxiety with the anxiety profile.
 */
import { LC_LEVELS } from "../../domain/bipolar";
import { dayLC } from "../../domain/mood";
import { isOn } from "../../domain/profile";
import { scheduleOf, sectionOf } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { UNUSUAL_OPTIONS } from "../../domain/types";
import { useMojo } from "../../state/store";
import { SelectButton } from "../../ui/controls";
import { EnergyField } from "../mood/EnergyField";
import { AnxietyDay } from "../shared/AnxietyDay";
import { YesNo } from "../shared/YesNo";
import { BedTonight } from "./BedTonight";
import { DoseSlotRow } from "./DoseSlotRow";
import { NoteField } from "./NoteField";
import { useActions } from "./useActions";
import { t } from "../../i18n";

export const MAX_SCREEN_HOURS = 10;

export function EveningBody({ r }: { r: DayRecord }) {
  const a = useActions();
  const { data, openSheet, date, mutateDay } = useMojo();
  const s = data.settings;
  const doses = scheduleOf(s).doses.filter((d) => sectionOf(d) === "evening");
  const hours = (n: number) => (n >= MAX_SCREEN_HOURS ? t("10 hours or more") : t(n === 1 ? "{n} hour" : "{n} hours", { n }));
  const screenOpts = Array.from({ length: MAX_SCREEN_HOURS }, (_, i) => ({ value: i + 1, label: hours(i + 1) }));
  const lc = r.lcDown != null || r.lcUp != null ? dayLC(r) : null;
  const divider = { paddingTop: 12, borderTop: "1px solid var(--divider)" };
  return (
    <>
      <BedTonight />
      {doses.map((d) => <DoseSlotRow key={d.id} slot={d} r={r} />)}
      <div className="col" style={{ gap: 14, ...divider }}>
        <span className="lab">{t("Looking back over today")}</span>
        {isOn(s, "mood") && <EnergyField r={r} />}
        {isOn(s, "anxiety") && <AnxietyDay r={r} />}
        {isOn(s, "mood") && (
          <a className="select" href="#mood" style={{ textDecoration: "none", color: "inherit" }}>
            <span>{lc ? `${t("Mood")} · ${t("down")} ${t(LC_LEVELS[lc.down].word).toLowerCase()} · ${t("up")} ${t(LC_LEVELS[lc.up].word).toLowerCase()}` : <span className="ph">{t("Rate today's mood")}</span>}</span>
            <span className="link">{t("Mood")} →</span>
          </a>
        )}
      </div>
      {isOn(s, "screen") && (
        <div className="col" style={{ gap: 8, ...divider }}>
          <span className="lab">{t("Screen time")}</span>
          <SelectButton label="Screen time" placeholder={t("Choose hours")} value={r.screen ? hours(r.screen) : undefined}
            onClick={() => openSheet({ type: "list", title: t("Screen time today"), sub: t("Round to the nearest hour from Digital Wellbeing"), options: screenOpts, value: r.screen, onPick: (v) => a.set((x) => { x.screen = Number(v); }) })} />
        </div>
      )}
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Unusual day?")}</span>
        <SelectButton label="Unusual day" placeholder={t("None")} value={r.unusual ? t(r.unusual) : undefined}
          onClick={() => openSheet({ type: "list", title: t("Unusual day?"), value: r.unusual ?? "", options: [{ value: "", label: t("None") }, ...UNUSUAL_OPTIONS.map((u) => ({ value: u, label: u }))],
            onPick: (v) => a.set((x) => { if (v === "") delete x.unusual; else x.unusual = v as DayRecord["unusual"]; }) })} />
      </div>
      {isOn(s, "period") && <YesNo label="Period today?" value={r.period} onChange={(v) => mutateDay(date, (x) => { if (v) x.period = true; else delete x.period; })} />}
      <div className="col" style={{ gap: 8 }}>
        <label className="lab" htmlFor="note">{t("Note")}</label>
        <NoteField key={date} initial={r.note ?? ""} onChange={(v) => mutateDay(date, (x) => { if (v.trim()) x.note = v; else delete x.note; })} />
      </div>
      <a className="btn ink block" href="#send" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}>{t("See tonight's row")}</a>
    </>
  );
}
