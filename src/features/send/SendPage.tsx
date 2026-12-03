import { fmtDate } from "../../domain/dates";
import { EXCEL_COLUMNS, decimalSep, rowCells, toTSV } from "../../domain/excel";
import { csvCell } from "../../domain/backup";
import { copyText, downloadText, isAbort, shareFile, shareText } from "../../platform/files";
import { useMojo } from "../../state/store";
import { DASH, sendItems } from "./sendItems";
import { PageHeader } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { t } from "../../i18n";

export function SendPage() {
  const { data, date, openSheet, markSent } = useMojo();
  const s = data.settings;
  const r = data.days[date] ?? {};
  const sep = decimalSep(s);
  const unsent = Object.keys(data.days).filter((d) => !data.days[d].sent).sort();
  const items = sendItems(r, s, sep);
  const missing = items.filter(([, v]) => v === DASH).map(([k]) => t(k).toLowerCase());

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
