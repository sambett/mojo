/**
 * Appointment view: the last four weeks on one page, as logged, to go through with your psychiatrist.
 * Plain counts and averages, then the main charts. Nothing is scored or interpreted. Save or print it from the phone.
 */
import { diffDays, fmtDate, today } from "../../domain/dates";
import { lastDates } from "../../domain/stats";
import { visitFacts } from "../../domain/visit";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { chartCards } from "../charts/catalog";
import { t } from "../../i18n";

const WEEKS = 4;
const CARDS = ["sum", "lc", "energy", "sleep", "doses", "panic"];

export function VisitPage() {
  const { data } = useMojo();
  const end = today(), dates = lastDates(end, WEEKS * 7);
  const f = visitFacts(data, dates);
  const appt = data.settings.nextAppt;
  const doseTotal = f.doses.taken + f.doses.late + f.doses.missed;
  const facts: [string, string][] = [
    [t("Days logged"), `${f.logged} / ${f.days}`],
    [t("Sleep, average a night"), f.sleepAvg == null ? "–" : `${f.sleepAvg.toFixed(1)} h (${t("{n} nights", { n: f.nightsLogged })})`],
    [t("Doses on time / late / missed"), doseTotal ? `${f.doses.taken} / ${f.doses.late} / ${f.doses.missed}` : "–"],
    [t("Mood days: up / down / mixed / steady"), f.mood.rated ? `${f.mood.up} / ${f.mood.down} / ${f.mood.mixed} / ${f.mood.steady}` : "–"],
    ...(f.anxAvg != null ? [[t("Anxiety, average of 10"), f.anxAvg.toFixed(1)] as [string, string]] : []),
    ...(f.panics ? [[t("Panic attacks"), String(f.panics)] as [string, string]] : []),
  ];
  return (
    <>
      <PageHeader title={t("Appointment view")} />
      <p className="s13 muted">
        {fmtDate(dates[0], { day: "numeric", month: "short" })} – {fmtDate(end, { day: "numeric", month: "short", year: "numeric" })}
        {appt && diffDays(end, appt) >= 0 ? ` · ${t("appointment {date}", { date: fmtDate(appt, { weekday: "short", day: "numeric", month: "short" }) })}` : ""}
      </p>
      <section className="card pad col" style={{ gap: 10 }}>
        <h2>{t("The last 4 weeks in numbers")}</h2>
        <dl className="dl">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      {f.logged > 0 ? chartCards({ data, dates, end, openHistory: () => { window.location.hash = "charts"; } }, CARDS) : <div className="empty">{t("No days logged in this period yet. Charts appear as you log.")}</div>}
      <button className="btn block" onClick={() => window.print()}>{t("Save or print this page")}</button>
      <p className="small muted">{t("Your own records, shown as logged. Mojo doesn't interpret them: that's for you and your psychiatrist.")}</p>
    </>
  );
}
