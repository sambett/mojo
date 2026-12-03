import { fmtDate, hm } from "../../domain/dates";
import { EXCEL_COLUMNS, decimalSep, formatNumber, rowCells, toTSV, waterLitres } from "../../domain/excel";
import { csvCell } from "../../domain/backup";
import { mealPillsStatus, moodWord, signed, sleepMinutes } from "../../domain/rules";
import { dayDownUp, moodSummary } from "../../domain/mood";
import { DAYLIGHT_LEVELS, showDuration, signsList, STRESS_LEVELS, WALK_LEVELS } from "../../domain/signals";
import { energyWord } from "../today/SignalInputs";
import { copyText, downloadText, isAbort, shareFile, shareText } from "../../platform/files";
import { useMojo } from "../../state/store";
import { napLabel } from "../today/useActions";
import { PageHeader } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { t } from "../../i18n";

export function SendPage() {
  const { data, date, openSheet, markSent } = useMojo();
  const s = data.settings;
  const r = data.days[date] ?? {};
  const sep = decimalSep(s);
  const sm = sleepMinutes(r);
  const unsent = Object.keys(data.days).filter((d) => !data.days[d].sent).sort();
  const dash = "–";
  const items: [string, string][] = [
    ["Mood", r.mood == null ? dash : `${t("{m} in Excel", { m: signed(r.mood) })} · ${r.checks?.length ? moodSummary(dayDownUp(r)) : t(moodWord(r.mood))}`],
    ["Bedtime", r.bed ?? dash], ["Woke up", r.wake ?? dash], ["Sleep", sm == null ? dash : hm(sm) + " min"],
    ["Night wake-ups", r.wakeups == null ? dash : String(r.wakeups)], ["Sleep quality", r.quality ? t("{n} of 5", { n: r.quality }) : dash],
    ["Morning meds", r.amStatus ? t(r.amStatus) + (r.am ? " · " + r.am : "") : dash],
    ["Evening meds", r.pmStatus ? t(r.pmStatus) + (r.pm ? " · " + r.pm : "") : dash],
    ["Noon meds", r.noonOn ? (r.noonStatus ? t(r.noonStatus) + (r.noon ? " · " + r.noon : "") : dash) : t("None due")],
    ["Meal pills", (mealPillsStatus(r, s) ? t(mealPillsStatus(r, s)) : dash)],
    ["Screen time", r.screen ? `${r.screen} h` : dash], ["First meal", r.meal1 ?? dash], ["Second meal", r.meal2 ?? dash],
    ["Walk", r.walkLvl != null ? t(WALK_LEVELS[r.walkLvl]) : r.walk ? t(r.walk === "Y" ? "Yes" : "No") : dash],
    ["Energy", r.energy == null ? dash : `${r.energy > 0 ? "+" : ""}${r.energy} · ${t(energyWord(r.energy))}`],
    ["Anxiety", r.anx == null ? dash : `${r.anx} / 10`],
    ["Early signs", !r.signs ? dash : (signsList(s.signs).filter((x) => r.signs?.[x.id]).map((x) => t(x.label)).join(", ") || t("None today"))],
    ["Stress or conflict", r.stress == null ? dash : t(STRESS_LEVELS[r.stress])],
    ["Daylight outdoors", r.dayMin != null ? (r.dayMin === 0 ? t("None") : `${showDuration(r.dayMin, r.dayUnit)} ${t(r.dayUnit === "h" ? "h" : "min")}`) + (r.dayAM ? ` · ${t("some before noon")}` : "")
      : r.dayLvl != null ? t(DAYLIGHT_LEVELS[r.dayLvl]) : dash],
    ["Water", r.glasses ? `${formatNumber(waterLitres(r.glasses, s.glassMl), sep)} L` : dash],
    ["Times peed", r.pees == null ? dash : String(r.pees)], ["Of which at night", r.pees == null ? dash : String(r.nightPees ?? 0)],
    ["Coffee", r.coffee == null ? dash : t("{n} cups", { n: r.coffee })],
    ["Naps", r.naps?.length ? `${r.naps.length} · ${napLabel(r.naps.reduce((x, y) => x + y, 0))}` : dash], ["Unusual day", r.unusual ? t(r.unusual) : dash],
  ];
  const missing = items.filter(([, v]) => v === dash).map(([k]) => t(k).toLowerCase());

  const done = (dates: string[], how: "shared" | "copied") => {
    markSent(dates);
    openSheet({
      type: "msg", title: t(how === "copied" ? "Copied" : "Sent"),
      text: how === "copied"
        ? t("Now paste it into column A of the next empty row in your Daily sheet.")
        : t("Open your WhatsApp chat on the laptop, copy the line, and paste it into column A of the next empty row in Daily."),
    });
  };
  const sendRows = async (dates: string[]) => {
    if (!dates.length) return openSheet({ type: "msg", title: t("Nothing to send"), text: t("Log something for this day first.") });
    try { done(dates, await shareText(toTSV(dates, data.days, s, sep))); }
    catch (e) { if (!isAbort(e)) openSheet({ type: "msg", title: t("Could not share"), text: t("Sharing is not available here. Try again from the installed app.") }); }
  };
  const copyRow = async () => {
    if (!data.days[date]) return;
    try { await copyText(toTSV([date], data.days, s, sep)); done([date], "copied"); }
    catch { openSheet({ type: "msg", title: t("Could not copy"), text: t("Copying is not available here.") }); }
  };
  const sendCsv = async () => {
    if (!data.days[date]) return;
    const delim = sep === "," ? ";" : ",";
    const csv = "﻿" + [EXCEL_COLUMNS.map(csvCell).join(delim), rowCells(date, r, s, sep).map(csvCell).join(delim)].join("\r\n");
    const name = `mojo-row-${date}.csv`;
    try { await shareFile(name, csv, "text/csv"); done([date], "shared"); }
    catch (e) { if (isAbort(e)) return; await downloadText(name, csv, "text/csv"); done([date], "shared"); }
  };

  return (
    <>
      <PageHeader title={t("Tonight's row")} />
      <p className="s13 muted">For the Daily sheet · {fmtDate(date)}{r.sent && <> <span className="tag ok">{t("sent")}</span></>}</p>
      <section className="card pad" aria-label={t("Logged")}>
        <dl className="dl">{items.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      {missing.length > 0 && <div className="banner"><span className="s13 muted">{t("Not logged yet: {list}.", { list: missing.join(", ") })}</span></div>}
      <section className="card pad col" style={{ gap: 10 }}>
        <strong style={{ fontSize: 14 }}>{t("How it gets to your Excel")}</strong>
        <ol className="s13 muted" style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
          <li>{t("Tap the button below. Your share menu opens with the row as one line of text.")}</li>
          <li>{t("Pick WhatsApp, then your own chat (\"Message yourself\").")}</li>
          <li>{t("On the laptop, open WhatsApp Web, copy the line, and paste it into column A of the next empty row in Daily. Then fill in the yes/no questions.")}</li>
        </ol>
        <p className="small muted">{t("Nothing goes to Google Drive or Google Sheets. It's only a message to yourself.")}</p>
      </section>
      <button className="btn primary block" style={{ minHeight: 54, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => sendRows(data.days[date] ? [date] : [])}>
        <Icon.send /> Send today's row to myself
      </button>
      {unsent.length > 1 && <button className="btn block" onClick={() => sendRows(unsent)}>Send all {unsent.length} unsent days</button>}
      <div className="grid2"><button className="btn" onClick={copyRow}>{t("Copy row")}</button><button className="btn" onClick={sendCsv}>{t("Send as CSV file")}</button></div>
      <p className="small muted">{t("If the columns land in one cell after pasting, use \"Send as CSV file\": open it on the laptop and copy the row from there. After a successful send, the day is marked \"sent\".")}</p>
    </>
  );
}
