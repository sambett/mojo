import { useState } from "react";
import { addDays, diffDays, fmtDate, hm, today, weekdayLetter } from "../../domain/dates";
import { gapDays } from "../../domain/rules";
import { formatNumber, decimalSep, waterLitres } from "../../domain/excel";
import { activeMealPills, mealPillsStatus, sleepMinutes, usualTime } from "../../domain/rules";
import { dayDownUp, moodSummary } from "../../domain/mood";
import { MoodCard } from "./MoodCard";
import { MoNod, WeekDots } from "./TodayExtras";
import { DueCards } from "./DueCards";
import type { DayRecord, DoseKey, Settings } from "../../domain/types";
import { UNUSUAL_OPTIONS } from "../../domain/types";
import { useMojo } from "../../state/store";
import { isDark, partOfDay } from "../../theme/theme";
import { Chip, Counter, PageHeader, Section, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { napLabel, useActions } from "./useActions";
import { t } from "../../i18n";

type SecKey = "morning" | "day" | "evening";

export function TodayPage() {
  const { data, date, setDate, openSheet, storageOk } = useMojo();
  const a = useActions();
  const s = data.settings;
  const r: DayRecord = data.days[date] ?? {};
  const t0 = today();
  const past = date < t0;
  const part = partOfDay();
  const [open, setOpen] = useState<Record<SecKey, boolean>>({ morning: part === "morning", day: part !== "evening", evening: part === "evening" });
  const toggle = (k: SecKey) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const sep = decimalSep(s);
  const sm = sleepMinutes(r);

  const label = (date === t0 ? t("Today") + ", " : date === addDays(t0, -1) ? t("Yesterday") + ", " : "") +
    fmtDate(date, date < addDays(t0, -1) ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long" });
  const greeting = t(past ? "Logging a past day" : part === "evening" ? "This evening" : part === "day" ? "Good afternoon" : "Good morning");
  const logged = [
    r.bed && r.wake && "sleep", (r.am || r.amStatus) && "morning dose", r.glasses && "water", r.pees && "peeing",
    r.coffee && "coffee", r.naps?.length && "naps", (r.checks?.length || r.mood != null) && "mood", (r.pm || r.pmStatus) && "evening dose",
  ].filter(Boolean).map((x) => t(x as string));
  const water = r.glasses ? `${formatNumber(waterLitres(r.glasses, s.glassMl), sep)} L` : "0 L";
  const coffee = (r.coffee ?? 0) >= 6 ? t("6+ cups") : t((r.coffee ?? 0) === 1 ? "{n} cup" : "{n} cups", { n: r.coffee ?? 0 });

  const summaries: Record<SecKey, string> = {
    morning: [
      sm == null ? t("Sleep not logged") : t("Last night {h}", { h: hm(sm) }),
      t("woke {n}×", { n: r.wakeups ?? 0 }) + (r.quality ? " · " + t("quality {q}", { q: r.quality }) : ""),
      r.am ? t("dose {time} ✓", { time: r.am }) : r.amStatus ? t("dose") + " " + t(r.amStatus).toLowerCase() : t("no morning dose yet"),
    ].join(" · "),
    day: [
      `${t("Water")} ${water}`, t("peed {n}", { n: r.pees ?? 0 }), `${t("coffee")} ${coffee}`,
      ...(r.naps?.length ? [t(r.naps.length > 1 ? "{n} naps" : "{n} nap", { n: r.naps.length })] : []),
      ...(r.walk ? [`${t("walk")} ${t(r.walk === "Y" ? "yes" : "no")}`] : []),
    ].join(" · "),
    evening: r.pm || r.pmStatus || r.screen || r.unusual
      ? `${t("Mood")} ${moodSummary(dayDownUp(r))}${r.pm ? " · " + t("dose {time} ✓", { time: r.pm }) : ""}`
      : t("Later: evening dose, screen time, unusual day, note"),
  };
  const order: SecKey[] = part === "evening" ? ["evening", "day", "morning"] : ["morning", "day", "evening"];
  const bodies: Record<SecKey, JSX.Element> = {
    morning: <MorningBody r={r} past={past} sm={sm} s={s} />,
    day: <DayBody r={r} past={past} s={s} water={water} coffee={coffee} />,
    evening: <EveningBody r={r} s={s} />,
  };

  return (
    <>
      <PageHeader note={isDark(s.theme) ? t("Evening mode") : ""} center={<MoNod />} />
      <div className="row">
        <button className="iconbtn" onClick={() => setDate(addDays(date, -1))} aria-label={t("Previous day")}><Icon.left /></button>
        <button className="btn" onClick={() => openSheet({ type: "calendar" })} aria-label={`Pick the day you are logging, now ${label}`}
          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "var(--field)" }}>
          <Icon.cal /><span>{label}</span>
        </button>
        <button className="iconbtn" onClick={() => date < t0 && setDate(addDays(date, 1))} disabled={date >= t0} aria-label={t("Next day")}><Icon.right /></button>
      </div>
      <div className="col">
        <h1>{greeting}</h1>
        <p className="s13 muted">{logged.length ? t("Logged: ") + logged.join(", ") : t("Nothing logged yet for this day.")}{r.sent && <> <span className="tag ok">{t("sent")}</span></>}</p>
        {!past && <WeekDots />}
      </div>
      {!storageOk && <div className="banner" style={{ borderColor: "var(--warn)" }}><strong>{t("This browser is not saving.")}</strong><span className="s13 muted">{t("Send your row before closing Mojo.")}</span></div>}
      {data.sleepingRow && (
        <div className="banner"><div className="between">
          <span className="s13"><strong>{t("Sleeping mode.")}</strong> Night taps go to {fmtDate(data.sleepingRow, { weekday: "short", day: "numeric", month: "short" })}.</span>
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
      <MoodCard r={r} />
      <WeekStrip />
      {order.map((k) => (
        <Section key={k} title={t({ morning: "Morning", day: "Through the day", evening: "Evening" }[k])} summary={summaries[k]} open={open[k]} onToggle={() => toggle(k)}>
          {bodies[k]}
        </Section>
      ))}
      {!past && <DueCards />}
    </>
  );
}

/** While filling in past days: jump to the next day with nothing logged, or back to today. */
function NextGap({ date }: { date: string }) {
  const { data, setDate, recallOnFill } = useMojo();
  const t0 = today();
  const next = gapDays(data.days, t0, Math.max(data.settings.gapDays || 7, diffDays(date, t0))).find((d) => d > date);
  return (
    <div className="row" style={{ gap: 14, flexWrap: "wrap" }}>
      {next && <button className="link" onClick={() => { recallOnFill([next]); setDate(next); }}>{t("Next missing day: {day} →", { day: fmtDate(next, { weekday: "short", day: "numeric" }) })}</button>}
      <button className="link" onClick={() => setDate(t0)}>{t("Back to today")}</button>
    </div>
  );
}

function WeekStrip() {
  const { data, date } = useMojo();
  let total = 0, count = 0;
  const bars = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6);
    const m = sleepMinutes(data.days[d]);
    const h = m == null ? 0 : m / 60;
    if (m != null) { total += h; count++; }
    const isDay = i === 6;
    return (
      <div key={d} className="col" style={{ alignItems: "center", gap: 4 }}>
        <div style={{ width: 10, height: Math.max(3, Math.round((h / 10) * 46)), borderRadius: 5, background: isDay ? "var(--accent)" : m == null ? "var(--divider)" : "var(--bar-off)" }} />
        <span style={{ fontSize: 11, color: isDay ? "var(--ink)" : "var(--muted)", fontWeight: isDay ? 700 : 400 }}>{weekdayLetter(d)}</span>
      </div>
    );
  });
  return (
    <section className="card pad between" aria-label={t("Sleep this week")}>
      <div className="col"><span style={{ fontWeight: 600, fontSize: 13 }}>{t("Sleep this week")}</span><span className="small muted">{count ? t("Average {n} h", { n: (total / count).toFixed(1) }) : t("No nights logged yet")}</span></div>
      <div className="row" style={{ alignItems: "flex-end", gap: 8 }}>{bars}</div>
    </section>
  );
}

function DoseRow({ k, label, r, s }: { k: DoseKey; label: string; r: DayRecord; s: Settings }) {
  const a = useActions();
  const { date } = useMojo();
  const t0 = r[k];
  const st = r[`${k}Status` as "amStatus"];
  const sub = t0 ? `${t("Taken at {time}", { time: t0 })} · ${t(st === "Late" ? "late" : "on time")}` : st ? t(st) : t("Usually {time}", { time: usualTime(s, k) });
  return (
    <div className="field between">
      <div className="row" style={{ gap: 10 }}>
        {t0 && st !== "Missed" && <svg key={t0} className="check-draw" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
        <div className="col"><span style={{ fontWeight: 600 }}>{t(label)}</span><span className="small muted">{sub}</span></div>
      </div>
      {t0 || st ? <button className="link" onClick={() => a.doseMenu(k)}>{t("Edit")}</button> : (
        <div className="row">
          <button className="link" onClick={() => a.skipDose(k)}>{t("Skip")}</button>
          <button className="btn primary" onClick={() => a.takeDose(k)}>{t(date === today() ? "Taken now" : "Add time")}</button>
        </div>
      )}
    </div>
  );
}

function TimeBox({ label, value, onNow, onEdit, showNow }: { label: string; value?: string; onNow: () => void; onEdit: () => void; showNow: boolean }) {
  return (
    <div className="field col">
      <span className="small muted">{t(label)}</span>
      <span className="num" style={{ fontSize: 22, fontWeight: 600 }}>{value ?? "–"}</span>
      <div className="row" style={{ gap: 14 }}>
        {showNow && <button className="link" onClick={onNow}>{t("Now")}</button>}
        <button className="link" onClick={onEdit}>{t(value ? "Edit" : "Set time")}</button>
      </div>
    </div>
  );
}

function MorningBody({ r, past, sm, s }: { r: DayRecord; past: boolean; sm: number | null; s: Settings }) {
  const a = useActions();
  return (
    <>
      <div className="grid2">
        <TimeBox label="Went to bed" value={r.bed} showNow={!r.bed && !past} onNow={a.bedNow} onEdit={() => a.editTime("bed", "Went to bed at")} />
        <TimeBox label="Woke up" value={r.wake} showNow={!r.wake && !past} onNow={a.wakeNow} onEdit={() => a.editTime("wake", "Woke up at")} />
      </div>
      <p className="small muted" style={{ marginTop: -6 }}>{t("Tap \"Now\" on \"Went to bed\" at night: anything you log until you wake up goes to the next morning's row.")}</p>
      <div className="between">
        <div className="col"><span style={{ fontWeight: 600 }}>{t("Woke up in the night")}</span><span className="small muted">{sm == null ? "Sleep not complete yet" : hm(sm) + " of sleep"}</span></div>
        <div className="row">
          <button className="round" onClick={() => a.bump("wakeups", -1)} aria-label={t("One less")}>−</button>
          <span className="num" style={{ minWidth: 22, textAlign: "center", fontSize: 22, fontWeight: 600 }}>{r.wakeups ?? 0}</span>
          <button className="round plus" onClick={() => a.bump("wakeups", 1)} aria-label={t("One more")}>+</button>
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span style={{ fontWeight: 600 }}>{t("Sleep quality")}</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 8 }}>
          {[1, 2, 3, 4, 5].map((q) => (
            <button key={q} className="q" aria-pressed={r.quality === q} onClick={() => a.set((x) => { if (x.quality === q) delete x.quality; else x.quality = q; })}>{q}</button>
          ))}
        </div>
        <div className="between small muted"><span>{t("Poor")}</span><span>{t("Great")}</span></div>
      </div>
      <DoseRow k="am" label="Morning dose" r={r} s={s} />
    </>
  );
}

function DayBody({ r, past, s, water, coffee }: { r: DayRecord; past: boolean; s: Settings; water: string; coffee: string }) {
  const a = useActions();
  const pills = activeMealPills(s);
  const peeCount = r.pees ?? 0;
  return (
    <>
      <Counter label={<>{t("Water")} <span className="num">{water}</span></>} sub={`${r.glasses ?? 0} × ${s.glassMl} ml`} onMinus={() => a.bump("glasses", -1)} onPlus={() => a.bump("glasses", 1)} minusLabel="Remove a glass" plusLabel="Add a glass" />
      <Counter label={<>{t("Peed")} <span className="num">{peeCount}</span> {t(peeCount === 1 ? "time" : "times")}</>} sub={t("{n} of them at night", { n: r.nightPees ?? 0 })} onMinus={() => a.bump("pees", -1)} onPlus={() => a.bump("pees", 1)} minusLabel="Remove one" plusLabel="Log one now" />
      <Counter label={<>{t("Coffee")} <span className="num">{coffee}</span></>} sub={t("Tap + for each cup")} onMinus={() => a.bump("coffee", -1)} onPlus={() => a.bump("coffee", 1)} minusLabel="One cup less" plusLabel="One more cup" />
      <Counter
        label={<>{t("Naps")} <span className="num">{r.naps?.length ?? 0}</span></>}
        sub={r.naps?.length ? `${r.naps.map(napLabel).join(" + ")} · ${t("{time} in total", { time: napLabel(r.naps.reduce((x, y) => x + y, 0)) })}` : t("Tap + after a nap, then pick how long")}
        onMinus={a.removeNap} onPlus={a.addNap} minusLabel="Remove the last nap" plusLabel="Log a nap" />
      <div className="grid2" style={{ paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        {(["meal1", "meal2"] as const).map((k, i) => (
          <div key={k} className="col" style={{ gap: 6 }}>
            <span className="lab">{t(i ? "Second meal" : "First meal")}</span>
            {r[k] ? <SelectButton value={<span className="num" style={{ fontWeight: 600 }}>{r[k]}</span>} placeholder="" label={`${i ? "Second" : "First"} meal at ${r[k]}, change`} onClick={() => a.editTime(k, i ? "Second meal at" : "First meal at")} />
              : <button className="btn dashed" onClick={() => a.mealNow(k)}>{t(past ? "Set time" : "Log now")}</button>}
          </div>
        ))}
      </div>
      {pills.length > 0 && (
        <div className="col" style={{ gap: 8, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
          <span style={{ fontWeight: 600 }}>{t("Meal pills")}</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {pills.map(([k, label]) => (
              <Chip key={k} check pressed={r.mp?.[k] === true} onClick={() => a.set((x) => { x.mp = { ...(x.mp ?? {}), [k]: !x.mp?.[k] }; })}>{t(label)}</Chip>
            ))}
          </div>
          <span className="small muted">Excel gets one status: {mealPillsStatus(r, s) || "not set yet"}</span>
        </div>
      )}
      <div className="between" style={{ paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        <span style={{ fontWeight: 600 }}>{t("Walk today?")}</span>
        <div className="row">
          {(["Y", "N"] as const).map((v) => <Chip key={v} pressed={r.walk === v} onClick={() => a.set((x) => { if (x.walk === v) delete x.walk; else x.walk = v; })}>{t(v === "Y" ? "Yes" : "No")}</Chip>)}
        </div>
      </div>
      <div className="col" style={{ gap: 10, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        <div className="between">
          <span style={{ fontWeight: 600 }}>{t("Noon dose today?")}</span>
          <div className="row">
            <Chip pressed={!!r.noonOn} onClick={() => a.set((x) => { x.noonOn = true; })}>{t("Yes")}</Chip>
            <Chip pressed={!r.noonOn} onClick={() => a.set((x) => { x.noonOn = false; delete x.noon; delete x.noonStatus; })}>{t("No")}</Chip>
          </div>
        </div>
        {r.noonOn && <DoseRow k="noon" label="Noon dose" r={r} s={s} />}
      </div>
    </>
  );
}

function EveningBody({ r, s }: { r: DayRecord; s: Settings }) {
  const a = useActions();
  const { openSheet, date, mutateDay } = useMojo();
  const screenOpts = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: i === 9 ? t("10 hours or more") : t(i === 0 ? "{n} hour" : "{n} hours", { n: i + 1 }) }));
  return (
    <>
      <DoseRow k="pm" label="Evening / night dose" r={r} s={s} />
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Screen time")}</span>
        <SelectButton label="Screen time" placeholder={t("Choose hours")} value={r.screen ? (r.screen >= 10 ? t("10 hours or more") : t(r.screen === 1 ? "{n} hour" : "{n} hours", { n: r.screen })) : undefined}
          onClick={() => openSheet({ type: "list", title: t("Screen time today"), sub: t("Round to the nearest hour from Digital Wellbeing"), options: screenOpts, value: r.screen, onPick: (v) => a.set((x) => { x.screen = Number(v); }) })} />
        <span className="small muted">{t("From Digital Wellbeing, at night")}</span>
      </div>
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

/** Local state while typing, saved as you type (no re-render jumps). */
function NoteField({ initial, onChange }: { initial: string; onChange: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return <textarea id="note" rows={3} value={v} placeholder={t("Anything worth remembering. Use the keyboard mic to speak.")} onChange={(e) => { setV(e.target.value); onChange(e.target.value); }} />;
}

