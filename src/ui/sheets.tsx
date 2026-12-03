/** Bottom sheets: time picker, list picker, calendar, quick note, message. One host renders whichever is open. */
import { useState } from "react";
import { addDays, fmtDate, fromMinutes, nowHM, p2, parseDate, today, toMinutes, ymd } from "../domain/dates";
import { useMojo } from "../state/store";
import type { SheetState } from "../state/store";
import { Icon } from "./Icons";
import { t } from "../i18n";

export function SheetHost() {
  const { sheet, openSheet } = useMojo();
  if (!sheet) return null;
  const close = () => openSheet(null);
  return (
    <>
      <div className="scrim" onClick={close} />
      <div className="sheet" role="dialog" aria-label={titleOf(sheet)}>
        <div className="grab" aria-hidden="true" />
        {sheet.type === "time" && <TimeSheet s={sheet} close={close} />}
        {sheet.type === "list" && <ListSheet s={sheet} close={close} />}
        {sheet.type === "calendar" && <CalendarSheet s={sheet} close={close} />}
        {sheet.type === "note" && <NoteSheet close={close} />}
        {sheet.type === "confirm" && (<><h2>{t(sheet.title)}</h2>{sheet.text && <p className="muted">{t(sheet.text)}</p>}
          <div className="grid2"><button className="btn" onClick={close}>{t("Cancel")}</button>
            <button className={sheet.danger ? "btn danger" : "btn primary"} onClick={() => { close(); sheet.onConfirm(); }}>{t(sheet.confirmLabel)}</button></div></>)}
        {sheet.type === "msg" && (<><h2>{t(sheet.title)}</h2><p className="muted">{t(sheet.text)}</p><button className="btn primary" onClick={close}>{t("OK")}</button></>)}
      </div>
    </>
  );
}

const titleOf = (s: SheetState) => (s.type === "calendar" ? t(s.title ?? "Pick a day") : s.type === "note" ? t("Quick note") : t(s.title));

function TimeSheet({ s, close }: { s: Extract<SheetState, { type: "time" }>; close: () => void }) {
  const [v, setV] = useState(s.value);
  const [h, m] = v.split(":").map(Number);
  const nudge = (d: number) => setV(fromMinutes(toMinutes(v) + d));
  return (
    <>
      <h2>{t(s.title)}</h2>
      <div className="tp-show num" aria-live="polite">{v}</div>
      <div className="row" style={{ justifyContent: "center", gap: 8 }}>
        <button className="chip" onClick={() => nudge(-1)} aria-label={t("One minute earlier")}>{t("−1 min")}</button>
        <button className="chip" onClick={() => setV(nowHM())}>{t("Now")}</button>
        <button className="chip" onClick={() => nudge(1)} aria-label={t("One minute later")}>{t("+1 min")}</button>
      </div>
      <span className="lab">{t("Hour")}</span>
      <div className="tp-grid">
        {Array.from({ length: 24 }, (_, hh) => (
          <button key={hh} className={"tp" + (hh === h ? " on" : "")} aria-pressed={hh === h} onClick={() => setV(`${p2(hh)}:${p2(m)}`)}>{p2(hh)}</button>
        ))}
      </div>
      <span className="lab">{t("Minutes")}</span>
      <div className="tp-grid">
        {Array.from({ length: 12 }, (_, i) => i * 5).map((mm) => (
          <button key={mm} className={"tp" + (mm === m ? " on" : Math.floor(m / 5) * 5 === mm ? " near" : "")} aria-pressed={mm === m} onClick={() => setV(`${p2(h)}:${p2(mm)}`)}>{p2(mm)}</button>
        ))}
      </div>
      <div className="grid2">
        <button className="btn" onClick={close}>{t("Cancel")}</button>
        <button className="btn primary" onClick={() => { close(); s.onSave(v); }}>{t("Save")}</button>
      </div>
      {s.onClear && <button className="link" style={{ alignSelf: "center" }} onClick={() => { close(); s.onClear!(); }}>{t("Clear this time")}</button>}
    </>
  );
}

function ListSheet({ s, close }: { s: Extract<SheetState, { type: "list" }>; close: () => void }) {
  const [v, setV] = useState(s.value);
  const pick = (val: string | number) => {
    if (s.confirmLabel) { setV(val); return; }
    close(); s.onPick(val);
  };
  return (
    <>
      <h2>{t(s.title)}</h2>
      {s.sub && <p className="s13 muted">{t(s.sub)}</p>}
      <div className="list">
        {s.options.map((o) => (
          <button key={String(o.value)} className="opt" aria-pressed={o.value === v} onClick={() => pick(o.value)}>
            <span className="col" style={{ gap: 2 }}>
              <span>{t(o.label)}</span>
              {o.hint && <span className="small muted" style={{ fontWeight: 400 }}>{t(o.hint)}</span>}
            </span>
            {o.value === v && <Icon.check />}
          </button>
        ))}
      </div>
      {s.confirmLabel ? (
        <div className="grid2">
          <button className="btn" onClick={close}>{t("Cancel")}</button>
          <button className="btn primary" onClick={() => { close(); if (v !== undefined) s.onPick(v); }}>{s.confirmLabel}</button>
        </div>
      ) : <button className="btn" onClick={close}>{t("Close")}</button>}
    </>
  );
}

function CalendarSheet({ s, close }: { s: Extract<SheetState, { type: "calendar" }>; close: () => void }) {
  const store = useMojo();
  const { data } = store;
  const date = s.value ?? store.date;
  const setDate = s.onPick ?? store.setDate;
  const showLogged = !s.onPick;
  const d0 = parseDate(date);
  const [ym, setYm] = useState({ y: d0.getFullYear(), m: d0.getMonth() });
  const t0 = today();
  const limit = s.future ? "9999-12-31" : t0;
  const first = new Date(ym.y, ym.m, 1);
  const startDow = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  const canNext = ymd(new Date(ym.y, ym.m + 1, 1)) <= limit;
  const go = (delta: number) => { const n = new Date(ym.y, ym.m + delta, 1); setYm({ y: n.getFullYear(), m: n.getMonth() }); };
  const pick = (ds: string) => { if (ds > limit) return; setDate(ds); close(); };
  return (
    <>
      <h2>{t(s.title ?? "Pick a day")}</h2>
      <div className="row" style={{ gap: 8 }}>
        <button className="chip" aria-pressed={date === t0} onClick={() => pick(t0)}>{t("Today")}</button>
        <button className="chip" aria-pressed={date === addDays(t0, -1)} onClick={() => pick(addDays(t0, -1))}>{t("Yesterday")}</button>
      </div>
      <div className="between">
        <button className="iconbtn" onClick={() => go(-1)} aria-label={t("Previous month")}><Icon.left /></button>
        <strong style={{ font: "500 18px Fraunces, Georgia, serif" }}>{fmtDate(ymd(first), { month: "long", year: "numeric" })}</strong>
        <button className="iconbtn" onClick={() => go(1)} disabled={!canNext} aria-label={t("Next month")}><Icon.right /></button>
      </div>
      <div className="row" style={{ justifyContent: "center", gap: 8 }}>
        <button className="chip" onClick={() => go(-12)} aria-label={t("One year back")}>{t("− 1 year")}</button>
        <button className="chip" onClick={() => go(12)} disabled={ymd(new Date(ym.y + 1, ym.m, 1)) > limit} aria-label={t("One year forward")}>{t("+ 1 year")}</button>
      </div>
      <div className="cal-grid cal-head" aria-hidden="true">{["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span key={i}>{x}</span>)}</div>
      <div className="cal-grid">
        {Array.from({ length: startDow }, (_, i) => <span key={"b" + i} />)}
        {Array.from({ length: daysIn }, (_, i) => {
          const ds = `${ym.y}-${p2(ym.m + 1)}-${p2(i + 1)}`;
          const logged = showLogged && !!data.days[ds];
          const cls = "cal-day" + (ds === date ? " sel" : "") + (ds === t0 ? " today" : "");
          return (
            <button key={ds} className={cls} disabled={ds > limit} onClick={() => pick(ds)} aria-current={ds === date ? "date" : undefined}
              aria-label={fmtDate(ds) + (logged ? ", logged" : "")}>
              <span>{i + 1}</span>{logged && <i />}
            </button>
          );
        })}
      </div>
      <div className="legend">{showLogged && <span><i className="cal-dot" />{t("Logged")}</span>}<span><i className="cal-ring" />{t("Today")}</span></div>
      <button className="btn" onClick={close}>{t("Close")}</button>
    </>
  );
}

function NoteSheet({ close }: { close: () => void }) {
  const { date, mutateDay } = useMojo();
  const [text, setText] = useState("");
  const save = () => {
    close();
    const txt = text.trim();
    if (txt) mutateDay(date, (r) => { r.note = r.note ? `${r.note} · ${txt}` : txt; }, t("Note added"));
  };
  return (
    <>
      <h2>{t("Quick note")}</h2>
      <textarea rows={4} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Type or use the keyboard mic")} aria-label={t("Quick note")} />
      <span className="small muted">{t("Added to this day's note.")}</span>
      <div className="grid2"><button className="btn" onClick={close}>{t("Cancel")}</button><button className="btn primary" onClick={save}>{t("Save")}</button></div>
    </>
  );
}
