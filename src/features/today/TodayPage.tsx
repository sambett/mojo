/**
 * Today: Morning / Through the day / Evening. The sections rotate: in the evening, Evening comes first.
 * Mood and anxiety check-ins live on their own pages (menu), not here.
 */
import { useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { decimalSep, formatNumber, waterLitres } from "../../domain/excel";
import { isOn } from "../../domain/profile";
import { sleepMinutes } from "../../domain/rules";
import type { DaySection } from "../../domain/schedule";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { isDark, partOfDay } from "../../theme/theme";
import { Chip, PageHeader, Section } from "../../ui/controls";
import { DayPicker } from "../shared/DayPicker";
import { DayBody } from "./DayBody";
import { DueCards } from "./DueCards";
import { EveningBody } from "./EveningBody";
import { MorningBody } from "./MorningBody";
import { NextGap } from "./NextGap";
import { QuickToday } from "./QuickToday";
import { sectionSummaries } from "./summaries";
import { MoNod, WeekDots } from "./TodayExtras";
import { useActions } from "./useActions";
import { WeekStrip } from "./WeekStrip";
import { t } from "../../i18n";

const TITLES: Record<DaySection, string> = { morning: "Morning", day: "Through the day", evening: "Evening" };

/** What the "Logged:" line lists, in order. Each entry: label and whether it's logged. */
function loggedList(r: DayRecord, on: (id: Parameters<typeof isOn>[1]) => boolean): string[] {
  const items: [string, unknown][] = [
    ["sleep", r.bed && r.wake], ["water", on("fluids") && r.glasses], ["peeing", on("fluids") && r.pees], ["coffee", on("coffee") && r.coffee],
    ["naps", on("naps") && r.naps?.length], ["mood", on("mood") && (r.checks?.length || r.mood != null)], ["energy", on("mood") && r.energy != null],
    ["anxiety", on("anxiety") && r.anx != null], ["panic attacks", on("anxiety") && r.panics?.length], ["early signs", on("mood") && r.signs], ["stress", r.stress != null],
  ];
  return items.filter(([, v]) => v).map(([k]) => t(k));
}

export function TodayPage() {
  const { data, date, storageOk, updateSettings } = useMojo();
  const a = useActions();
  const s = data.settings;
  const r: DayRecord = data.days[date] ?? {};
  const past = date < today();
  const part = partOfDay();
  const [open, setOpen] = useState<Record<DaySection, boolean>>({ morning: part === "morning", day: part !== "evening", evening: part === "evening" });
  const sm = sleepMinutes(r);
  const sep = decimalSep(s);
  const on = (id: Parameters<typeof isOn>[1]) => isOn(s, id);
  const greeting = t(past ? "Logging a past day" : part === "evening" ? "This evening" : part === "day" ? "Good afternoon" : "Good morning");
  const logged = loggedList(r, on);
  const water = r.glasses ? `${formatNumber(waterLitres(r.glasses, s.glassMl), sep)} L` : "0 L";
  const coffee = (r.coffee ?? 0) >= 6 ? t("6+ cups") : t((r.coffee ?? 0) === 1 ? "{n} cup" : "{n} cups", { n: r.coffee ?? 0 });
  const summaries = sectionSummaries(r, s, sm, water, coffee);
  const order: DaySection[] = part === "evening" ? ["evening", "day", "morning"] : ["morning", "day", "evening"];
  const bodies: Record<DaySection, JSX.Element> = {
    morning: <MorningBody r={r} past={past} sm={sm} />,
    day: <DayBody r={r} past={past} water={water} coffee={coffee} />,
    evening: <EveningBody r={r} />,
  };

  return (
    <>
      <PageHeader note={isDark(s.theme) ? t("Evening mode") : ""} center={<MoNod />} />
      <DayPicker />
      <div className="col">
        <h1>{greeting}</h1>
        <p className="s13 muted">{logged.length ? t("Logged: ") + logged.join(", ") : t("Nothing logged yet for this day.")}{r.sent && <> <span className="tag ok">{t("sent")}</span></>}</p>
        {!past && <WeekDots />}
      </div>
      {!storageOk && <div className="banner" style={{ borderColor: "var(--warn)" }}><strong>{t("This browser is not saving.")}</strong><span className="s13 muted">{t("Send your row before closing Mojo.")}</span></div>}
      {data.sleepingRow && (
        <div className="banner"><div className="between">
          <span className="s13"><strong>{t("Sleeping mode.")}</strong> {t("Night taps go to {date}.", { date: fmtDate(data.sleepingRow, { weekday: "short", day: "numeric", month: "short" }) })}</span>
          <button className="btn primary" onClick={a.wakeNow}>{t("I'm up")}</button>
        </div></div>
      )}
      {past && (
        <div className="banner">
          <p className="s13 muted">{t("You're filling in a past day. Type the times with Edit instead of tapping \"now\". This row is sent with the date {date}.", { date: date.split("-").reverse().join("/") })}</p>
          <div><Chip pressed={!!r.recalled} check onClick={() => a.set((x) => { x.recalled = !x.recalled; })}>{t("Filled in later from memory")}</Chip></div>
          <span className="small muted">{t(r.recalled ? "Notes will start with [recalled] in Excel." : "Turn on if you are remembering this day rather than reading notes you took.")}</span>
          <NextGap date={date} />
        </div>
      )}
      {s.quickToday ? <QuickToday r={r} /> : <WeekStrip />}
      {!s.quickToday && order.map((k) => (
        <Section key={k} title={t(TITLES[k])} summary={summaries[k]} open={open[k]} onToggle={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}>
          {bodies[k]}
        </Section>
      ))}
      {!s.quickToday && <button className="link" style={{ alignSelf: "center" }} onClick={() => updateSettings({ quickToday: true })}>{t("Just the basics tonight")}</button>}
      {!past && <DueCards />}
    </>
  );
}
