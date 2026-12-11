/**
 * Calendar reminders: Mojo can't send notifications by itself (no server), so it writes a calendar file
 * (.ics) with a daily reminder for each dose time, the evening log and bedtime. Import it once into the phone's
 * calendar and the phone does the reminding, offline. Pure functions: the file text is built here, saving it is elsewhere.
 */
import { scheduleOf } from "./schedule";
import type { Settings } from "./types";

export interface ReminderPrefs {
  off: string[]; // ids of reminders switched off (all are on once you make the file)
  logTime: string; // "Log your evening" time
  bedTime: string; // "Time to wind down" time
}
export const DEFAULT_REMINDERS: ReminderPrefs = { off: [], logTime: "21:00", bedTime: "22:30" };

export interface Reminder { id: string; title: string; time: string }

export const APP_URL = "https://sambett.github.io/mojo/#today";

/** Every reminder Mojo can make: one per dose that has a usual time (meal-tied doses have none), the evening log, and bedtime. */
export function reminderList(s: Settings): Reminder[] {
  const p = { ...DEFAULT_REMINDERS, ...s.reminders };
  const doses = scheduleOf(s).doses.filter((d) => !d.meal && d.time).map((d) => ({ id: `dose-${d.id}`, title: d.name, time: d.time! }));
  return [...doses, { id: "log", title: "Log your evening in Mojo", time: p.logTime }, { id: "bed", title: "Going to bed? Tap it in Mojo", time: p.bedTime }];
}

/** The ones left switched on. */
export const activeReminders = (s: Settings): Reminder[] => reminderList(s).filter((r) => !(s.reminders?.off ?? []).includes(r.id));

const esc = (x: string) => x.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
/** Lines over 75 bytes are folded with a leading space, as the calendar format requires. */
function fold(line: string): string {
  const enc = new TextEncoder(), out: string[] = [];
  let cur = "", len = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ""; len = 0; }
    cur += ch; len += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}
const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

const nextDay = (ymd: string) => { const d = new Date(ymd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ""); };

/** The calendar file: each reminder repeats every day at its time (floating, so it follows the phone's time zone). */
export function buildIcs(list: Reminder[], from: string, now = new Date()): string {
  const day = from.replace(/-/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mojo//Reminders//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Mojo"];
  for (const r of list) {
    const [h, m] = r.time.split(":").map(Number);
    const total = h * 60 + m + 5, wraps = total >= 1440, endH = Math.floor((total % 1440) / 60), endM = total % 60;
    const endDay = wraps ? nextDay(from) : day;
    lines.push(
      "BEGIN:VEVENT", `UID:mojo-${r.id}@mojo`, `DTSTAMP:${stamp(now)}`,
      `DTSTART:${day}T${pad(h)}${pad(m)}00`, `DTEND:${endDay}T${pad(endH)}${pad(endM)}00`, "RRULE:FREQ=DAILY",
      `SUMMARY:${esc(r.title)}`, `DESCRIPTION:${esc("Open Mojo to log it.")}`, `URL:${APP_URL}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(r.title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
