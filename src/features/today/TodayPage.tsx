import { useState } from "react";
import { addDays, fmtDate, hm, today, weekdayLetter } from "../../domain/dates";
import { formatNumber, decimalSep, waterLitres } from "../../domain/excel";
import { activeMealPills, mealPillsStatus, moodWord, signed, sleepMinutes, usualTime } from "../../domain/rules";
import type { DayRecord, DoseKey, Settings } from "../../domain/types";
import { UNUSUAL_OPTIONS } from "../../domain/types";
import { useMojo } from "../../state/store";
import { isDark, partOfDay } from "../../theme/theme";
import { Chip, Counter, PageHeader, Section, SelectButton } from "../../ui/controls";
import { Icon } from "../../ui/Icons";
import { napLabel, useActions } from "./useActions";

type SecKey = "morning" | "day" | "evening";

export function TodayPage() {
  const { data, date, setDate, openSheet, storageOk } = useMojo();
  const a = useActions();
  const s = data.settings;
  const r: DayRecord = data.days[date] ?? {};
  const t = today();
  const past = date < t;
  const part = partOfDay();
  const [open, setOpen] = useState<Record<SecKey, boolean>>({ morning: part === "morning", day: part !== "evening", evening: part === "evening" });
  const toggle = (k: SecKey) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const sep = decimalSep(s);
  const sm = sleepMinutes(r);

  const label = (date === t ? "Today, " : date === addDays(t, -1) ? "Yesterday, " : "") +
    fmtDate(date, date < addDays(t, -1) ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long" });
  const greeting = past ? "Logging a past day" : part === "evening" ? "This evening" : part === "day" ? "Good afternoon" : "Good morning";
  const logged = [
    r.bed && r.wake && "sleep", (r.am || r.amStatus) && "morning dose", r.glasses && "water", r.pees && "peeing",
    r.coffee && "coffee", r.naps?.length && "naps", r.mood != null && "mood", (r.pm || r.pmStatus) && "evening dose",
  ].filter(Boolean) as string[];
  const water = r.glasses ? `${formatNumber(waterLitres(r.glasses, s.glassMl), sep)} L` : "0 L";
  const coffee = (r.coffee ?? 0) >= 6 ? "6+ cups" : `${r.coffee ?? 0} ${(r.coffee ?? 0) === 1 ? "cup" : "cups"}`;

  const summaries: Record<SecKey, string> = {
    morning: `${sm == null ? "Sleep not logged" : "Last night " + hm(sm)} · woke ${r.wakeups ?? 0}×${r.quality ? " · quality " + r.quality : ""} · ${r.am ? "dose " + r.am + " ✓" : r.amStatus ? "dose " + r.amStatus.toLowerCase() : "no morning dose yet"}`,
    day: `Water ${water} · peed ${r.pees ?? 0} · coffee ${coffee}${r.naps?.length ? ` · ${r.naps.length} nap${r.naps.length > 1 ? "s" : ""}` : ""}${r.walk ? " · walk " + (r.walk === "Y" ? "yes" : "no") : ""}`,
    evening: r.mood != null || r.pm || r.pmStatus
      ? `Mood ${r.mood == null ? "not set" : signed(r.mood)}${r.pm ? " · dose " + r.pm + " ✓" : ""}`
      : "Later: mood, evening dose, screen time, unusual day, note",
  };
  const order: SecKey[] = part === "evening" ? ["evening", "day", "morning"] : ["morning", "day", "evening"];
  const bodies: Record<SecKey, JSX.Element> = {
    morning: <MorningBody r={r} past={past} sm={sm} s={s} />,
    day: <DayBody r={r} past={past} s={s} water={water} coffee={coffee} />,
    evening: <EveningBody r={r} s={s} />,
  };

  return (
    <>
      <PageHeader note={isDark(s.theme) ? "Evening mode" : ""} />
      <div className="row">
        <button className="iconbtn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><Icon.left /></button>
        <button className="btn" onClick={() => openSheet({ type: "calendar" })} aria-label={`Pick the day you are logging, now ${label}`}
          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "var(--field)" }}>
          <Icon.cal /><span>{label}</span>
        </button>
        <button className="iconbtn" onClick={() => date < t && setDate(addDays(date, 1))} disabled={date >= t} aria-label="Next day"><Icon.right /></button>
      </div>
      <div className="col">
        <h1>{greeting}</h1>
        <p className="s13 muted">{logged.length ? "Logged: " + logged.join(", ") : "Nothing logged yet for this day."}{r.sent && <> <span className="tag ok">sent</span></>}</p>
      </div>
      {!storageOk && <div className="banner" style={{ borderColor: "var(--warn)" }}><strong>This browser is not saving.</strong><span className="s13 muted">Send your row before closing Mojo.</span></div>}
      {data.sleepingRow && (
        <div className="banner"><div className="between">
          <span className="s13"><strong>Sleeping mode.</strong> Night taps go to {fmtDate(data.sleepingRow, { weekday: "short", day: "numeric", month: "short" })}.</span>
          <button className="btn primary" onClick={a.wakeNow}>I'm up</button>
        </div></div>
      )}
      {past && (
        <div className="banner">
          <p className="s13 muted">You're filling in a past day. Type the times with Edit instead of tapping "now". This row is sent with the date {date.split("-").reverse().join("/")}.</p>
          <div><Chip pressed={!!r.recalled} check onClick={() => a.set((x) => { x.recalled = !x.recalled; })}>Filled in later from memory</Chip></div>
          <span className="small muted">{r.recalled ? "Notes will start with [recalled] in Excel." : "Turn on if you are remembering this day rather than reading notes you took."}</span>
        </div>
      )}
      <WeekStrip />
      {order.map((k) => (
        <Section key={k} title={{ morning: "Morning", day: "Through the day", evening: "Evening" }[k]} summary={summaries[k]} open={open[k]} onToggle={() => toggle(k)}>
          {bodies[k]}
        </Section>
      ))}
    </>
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
    <section className="card pad between" aria-label="Sleep this week">
      <div className="col"><span style={{ fontWeight: 600, fontSize: 13 }}>Sleep this week</span><span className="small muted">{count ? `Average ${(total / count).toFixed(1)} h` : "No nights logged yet"}</span></div>
      <div className="row" style={{ alignItems: "flex-end", gap: 8 }}>{bars}</div>
    </section>
  );
}

function DoseRow({ k, label, r, s }: { k: DoseKey; label: string; r: DayRecord; s: Settings }) {
  const a = useActions();
  const { date } = useMojo();
  const t = r[k];
  const st = r[`${k}Status` as "amStatus"];
  const sub = t ? `Taken at ${t}${st === "Late" ? " · late" : " · on time"}` : st ?? `Usually ${usualTime(s, k)}`;
  return (
    <div className="field between">
      <div className="col"><span style={{ fontWeight: 600 }}>{label}</span><span className="small muted">{sub}</span></div>
      {t || st ? <button className="link" onClick={() => a.doseMenu(k)}>Edit</button> : (
        <div className="row">
          <button className="link" onClick={() => a.skipDose(k)}>Skip</button>
          <button className="btn primary" onClick={() => a.takeDose(k)}>{date === today() ? "Taken now" : "Add time"}</button>
        </div>
      )}
    </div>
  );
}

function TimeBox({ label, value, onNow, onEdit, showNow }: { label: string; value?: string; onNow: () => void; onEdit: () => void; showNow: boolean }) {
  return (
    <div className="field col">
      <span className="small muted">{label}</span>
      <span className="num" style={{ fontSize: 22, fontWeight: 600 }}>{value ?? "–"}</span>
      <div className="row" style={{ gap: 14 }}>
        {showNow && <button className="link" onClick={onNow}>Now</button>}
        <button className="link" onClick={onEdit}>{value ? "Edit" : "Set time"}</button>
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
      <p className="small muted" style={{ marginTop: -6 }}>Tap "Now" on "Went to bed" at night: anything you log until you wake up goes to the next morning's row.</p>
      <div className="between">
        <div className="col"><span style={{ fontWeight: 600 }}>Woke up in the night</span><span className="small muted">{sm == null ? "Sleep not complete yet" : hm(sm) + " of sleep"}</span></div>
        <div className="row">
          <button className="round" onClick={() => a.bump("wakeups", -1)} aria-label="One less">−</button>
          <span className="num" style={{ minWidth: 22, textAlign: "center", fontSize: 22, fontWeight: 600 }}>{r.wakeups ?? 0}</span>
          <button className="round plus" onClick={() => a.bump("wakeups", 1)} aria-label="One more">+</button>
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span style={{ fontWeight: 600 }}>Sleep quality</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 8 }}>
          {[1, 2, 3, 4, 5].map((q) => (
            <button key={q} className="q" aria-pressed={r.quality === q} onClick={() => a.set((x) => { if (x.quality === q) delete x.quality; else x.quality = q; })}>{q}</button>
          ))}
        </div>
        <div className="between small muted"><span>Poor</span><span>Great</span></div>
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
      <Counter label={<>Water <span className="num">{water}</span></>} sub={`${r.glasses ?? 0} × ${s.glassMl} ml`} onMinus={() => a.bump("glasses", -1)} onPlus={() => a.bump("glasses", 1)} minusLabel="Remove a glass" plusLabel="Add a glass" />
      <Counter label={<>Peed <span className="num">{peeCount}</span> {peeCount === 1 ? "time" : "times"}</>} sub={`${r.nightPees ?? 0} of them at night`} onMinus={() => a.bump("pees", -1)} onPlus={() => a.bump("pees", 1)} minusLabel="Remove one" plusLabel="Log one now" />
      <Counter label={<>Coffee <span className="num">{coffee}</span></>} sub="Tap + for each cup" onMinus={() => a.bump("coffee", -1)} onPlus={() => a.bump("coffee", 1)} minusLabel="One cup less" plusLabel="One more cup" />
      <Counter
        label={<>Naps <span className="num">{r.naps?.length ?? 0}</span></>}
        sub={r.naps?.length ? `${r.naps.map(napLabel).join(" + ")} · ${napLabel(r.naps.reduce((x, y) => x + y, 0))} in total` : "Tap + after a nap, then pick how long"}
        onMinus={a.removeNap} onPlus={a.addNap} minusLabel="Remove the last nap" plusLabel="Log a nap" />
      <div className="grid2" style={{ paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        {(["meal1", "meal2"] as const).map((k, i) => (
          <div key={k} className="col" style={{ gap: 6 }}>
            <span className="lab">{i ? "Second meal" : "First meal"}</span>
            {r[k] ? <SelectButton value={<span className="num" style={{ fontWeight: 600 }}>{r[k]}</span>} placeholder="" label={`${i ? "Second" : "First"} meal at ${r[k]}, change`} onClick={() => a.editTime(k, i ? "Second meal at" : "First meal at")} />
              : <button className="btn dashed" onClick={() => a.mealNow(k)}>{past ? "Set time" : "Log now"}</button>}
          </div>
        ))}
      </div>
      {pills.length > 0 && (
        <div className="col" style={{ gap: 8, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
          <span style={{ fontWeight: 600 }}>Meal pills</span>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            {pills.map(([k, label]) => (
              <Chip key={k} check pressed={r.mp?.[k] === true} onClick={() => a.set((x) => { x.mp = { ...(x.mp ?? {}), [k]: !x.mp?.[k] }; })}>{label}</Chip>
            ))}
          </div>
          <span className="small muted">Excel gets one status: {mealPillsStatus(r, s) || "not set yet"}</span>
        </div>
      )}
      <div className="between" style={{ paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        <span style={{ fontWeight: 600 }}>Walk today?</span>
        <div className="row">
          {(["Y", "N"] as const).map((v) => <Chip key={v} pressed={r.walk === v} onClick={() => a.set((x) => { if (x.walk === v) delete x.walk; else x.walk = v; })}>{v === "Y" ? "Yes" : "No"}</Chip>)}
        </div>
      </div>
      <div className="col" style={{ gap: 10, paddingTop: 12, borderTop: "1px solid var(--divider)" }}>
        <div className="between">
          <span style={{ fontWeight: 600 }}>Noon dose today?</span>
          <div className="row">
            <Chip pressed={!!r.noonOn} onClick={() => a.set((x) => { x.noonOn = true; })}>Yes</Chip>
            <Chip pressed={!r.noonOn} onClick={() => a.set((x) => { x.noonOn = false; delete x.noon; delete x.noonStatus; })}>No</Chip>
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
  const screenOpts = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: i === 9 ? "10 hours or more" : `${i + 1} ${i === 0 ? "hour" : "hours"}` }));
  return (
    <>
      <div className="field col" style={{ gap: 10 }}>
        <div className="between">
          <div className="col"><span style={{ fontWeight: 600 }}>Mood today</span><span className="small muted">−5 low · 0 stable · +5 high</span></div>
          <div className="row">
            <button className="round" onClick={() => a.set((x) => { x.mood = x.mood == null ? 0 : Math.max(-5, x.mood - 1); })} aria-label="Lower mood">−</button>
            <span className="num" style={{ minWidth: 40, textAlign: "center", fontSize: 24, fontWeight: 600 }}>{r.mood == null ? "–" : signed(r.mood)}</span>
            <button className="round plus" onClick={() => a.set((x) => { x.mood = x.mood == null ? 0 : Math.min(5, x.mood + 1); })} aria-label="Higher mood">+</button>
          </div>
        </div>
        <div aria-hidden="true" style={{ position: "relative", height: 8, borderRadius: 4, background: "linear-gradient(90deg,var(--low),var(--border) 50%,var(--high))" }}>
          {r.mood != null && <span style={{ position: "absolute", top: "50%", left: `${(r.mood + 5) * 10}%`, width: 18, height: 18, margin: "-9px 0 0 -9px", borderRadius: 999, background: "var(--card)", border: "3px solid var(--ink)" }} />}
        </div>
        <span className="s13 muted" style={{ fontWeight: 600 }}>{moodWord(r.mood)}</span>
      </div>
      <DoseRow k="pm" label="Evening / night dose" r={r} s={s} />
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">Screen time</span>
        <SelectButton label="Screen time" placeholder="Choose hours" value={r.screen ? (r.screen >= 10 ? "10 hours or more" : `${r.screen} ${r.screen === 1 ? "hour" : "hours"}`) : undefined}
          onClick={() => openSheet({ type: "list", title: "Screen time today", sub: "Round to the nearest hour from Digital Wellbeing", options: screenOpts, value: r.screen, onPick: (v) => a.set((x) => { x.screen = Number(v); }) })} />
        <span className="small muted">From Digital Wellbeing, at night</span>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">Unusual day?</span>
        <SelectButton label="Unusual day" placeholder="None" value={r.unusual}
          onClick={() => openSheet({ type: "list", title: "Unusual day?", value: r.unusual ?? "", options: [{ value: "", label: "None" }, ...UNUSUAL_OPTIONS.map((u) => ({ value: u, label: u }))],
            onPick: (v) => a.set((x) => { if (v === "") delete x.unusual; else x.unusual = v as DayRecord["unusual"]; }) })} />
      </div>
      <div className="col" style={{ gap: 8 }}>
        <label className="lab" htmlFor="note">Note</label>
        <NoteField key={date} initial={r.note ?? ""} onChange={(v) => mutateDay(date, (x) => { if (v.trim()) x.note = v; else delete x.note; })} />
      </div>
      <a className="btn ink block" href="#send" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}>See tonight's row</a>
    </>
  );
}

/** Local state while typing, saved as you type (no re-render jumps). */
function NoteField({ initial, onChange }: { initial: string; onChange: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return <textarea id="note" rows={3} value={v} placeholder="Anything worth remembering. Use the keyboard mic to speak." onChange={(e) => { setV(e.target.value); onChange(e.target.value); }} />;
}

