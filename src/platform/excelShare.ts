import { copyText, isAbort, shareText } from "./files";

/** Sends rows meant for another Excel sheet (Prescriptions, Weight) as tab-separated text. */
export async function sendRowsToExcel(rows: string[][], openMsg: (title: string, text: string) => void, sheetName: string): Promise<void> {
  if (!rows.length) { openMsg("Nothing to send", "Add something first."); return; }
  const text = rows.map((r) => r.join("\t")).join("\n");
  const how = `This is the full list. In the ${sheetName} sheet, clear the old rows, click cell A2 and paste.`;
  try {
    const res = await shareText(text);
    openMsg(res === "copied" ? "Copied" : "Sent", how);
  } catch (e) {
    if (isAbort(e)) return;
    try { await copyText(text); openMsg("Copied", how); } catch { openMsg("Could not send", "Sharing is not available here."); }
  }
}
