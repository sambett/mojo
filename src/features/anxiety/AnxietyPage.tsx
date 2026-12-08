/**
 * Anxiety page (anxiety profile). Things that happen go here as they happen: panic attacks, as-needed doses, exposure practice.
 * Once-a-day items follow the kinds of anxiety picked in Settings (worry, panic, social).
 * The day's average and worst anxiety are on Today › Evening.
 */
import { useState } from "react";
import { ANTIC_LEVELS, AVOID_SENSATIONS, AVOID_SITUATIONS, BODY_SYMPTOMS, FULL_ATTACK_MIN, IMPAIR_LEVELS, SAFETY, dayAnxiety } from "../../domain/anxiety";
import type { Panic } from "../../domain/anxiety";
import { setLevel } from "../../domain/bipolar";
import { fmtDate, today } from "../../domain/dates";
import { showDuration } from "../../domain/duration";
import { anxOn, isOn } from "../../domain/profile";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { DurationInput } from "../../ui/DurationInput";
import { DayPicker } from "../shared/DayPicker";
import { LevelRow, MiniLevels } from "../shared/LevelRow";
import { PrnCard } from "../shared/PrnCard";
import { StressField } from "../shared/StressField";
import { TagChips } from "../shared/TagChips";
import { YesNo } from "../shared/YesNo";
import { ExposureCard } from "./ExposureCard";
import { PanicForm } from "./PanicForm";
import { takePanicRequest } from "./panicNav";
import { t } from "../../i18n";

const N = (n: number) => Array.from({ length: n }, (_, i) => i);

export function AnxietyPage() {
  const { data, date, mutateDay } = useMojo();
  const s = data.settings;
  const r: DayRecord = data.days[date] ?? {};
  const [form, setForm] = useState<{ edit?: Panic } | null>(() => {
    const req = takePanicRequest();
    if (!req) return null;
    return { edit: req === "new" ? undefined : data.days[date]?.panics?.find((x) => x.id === req) };
  });
  if (form) return <PanicForm key={form.edit?.id ?? "new"} edit={form.edit} onDone={() => setForm(null)} />;

  const panic = anxOn(s, "panic"), gad = anxOn(s, "gad"), social = anxOn(s, "social");
  const panics = r.panics ?? [];
  const day = dayAnxiety(r);
  const set = (fn: (x: DayRecord) => void) => mutateDay(date, fn);
  return (
    <>
      <PageHeader title={t("Anxiety")} />
      <DayPicker />
      <p className="s13 muted">{date === today() ? t("Log attacks, extra doses and practice as they happen. The rest once a day, in the evening.") : fmtDate(date)}</p>
      <a className="banner" href="#today" style={{ textDecoration: "none", color: "inherit" }}>
        <span className="between"><span className="s13"><strong>{t("Anxiety today")}</strong> · {day.avg == null ? t("rate it on Today › Evening") : t("average {a}, worst {p}", { a: Math.round(day.avg * 10) / 10, p: day.peak ?? "–" })}</span><span className="link">{t("Evening")} →</span></span>
      </a>

      {panic && (
        <section className="card pad col" style={{ gap: 10 }}>
          <h2>{t("Panic attacks")}</h2>
          {panics.length === 0 && <span className="s13 muted">{t("None logged for this day.")}</span>}
          {panics.map((p) => (
            <button key={p.id} className="panic" onClick={() => setForm({ edit: p })}>
              <span className="sev">{p.peak}</span>
              <span className="col">
                <strong>{p.t}{p.blue === "yes" ? ` · ${t("out of the blue")}` : ""}</strong>
                <span className="small muted">
                  {[p.min != null ? `${showDuration(p.min, p.unit)} ${t(p.unit === "h" ? "h" : "min")}` : "",
                    p.symptoms?.length ? t((p.symptoms.length >= FULL_ATTACK_MIN ? "{n} symptoms" : "{n} symptoms (limited)"), { n: p.symptoms.length }) : "",
                    p.where ?? ""].filter(Boolean).join(" · ") || t("Tap to add details")}
                </span>
              </span>
              <span className="small muted">{t("Edit")}</span>
            </button>
          ))}
          <button className="btn primary" onClick={() => setForm({})}>{t("Log a panic attack")}</button>
        </section>
      )}

      {isOn(s, "prn") && <PrnCard r={r} />}
      <ExposureCard r={r} />

      <section className="card pad col" style={{ gap: 14 }}>
        <h2>{t("Today, looking back")}</h2>
        {panic && <LevelRow label="Fear of another attack" hint="share of the day" levels={["0", "<¼", "¼–½", ">½"]} value={r.antic} word={(v) => ANTIC_LEVELS[v]}
          onChange={(v) => set((x) => { if (v == null) delete x.antic; else x.antic = v; })} />}
        <YesNo label="Avoided something because of anxiety?" value={r.avoided} onChange={(v) => set((x) => { if (v == null) { delete x.avoided; delete x.avoidTags; } else x.avoided = v; })} />
        {r.avoided && <>
          <TagChips label="Places or situations" options={AVOID_SITUATIONS} value={r.avoidTags?.filter((x) => AVOID_SITUATIONS.some(([k]) => k === x))}
            onChange={(v) => set((x) => { const keep = (x.avoidTags ?? []).filter((k) => !AVOID_SITUATIONS.some(([id]) => id === k)); const n = [...keep, ...(v ?? [])]; if (n.length) x.avoidTags = n; else delete x.avoidTags; })} />
          {panic && <TagChips label="Things that bring on body sensations" options={AVOID_SENSATIONS} value={r.avoidTags?.filter((x) => AVOID_SENSATIONS.some(([k]) => k === x))}
            onChange={(v) => set((x) => { const keep = (x.avoidTags ?? []).filter((k) => !AVOID_SENSATIONS.some(([id]) => id === k)); const n = [...keep, ...(v ?? [])]; if (n.length) x.avoidTags = n; else delete x.avoidTags; })} />}
        </>}
        <TagChips label="Things I did to feel safe" options={SAFETY} value={r.safety} onChange={(v) => set((x) => { if (v) x.safety = v; else delete x.safety; })} />
      </section>

      {gad && (
        <section className="card pad col" style={{ gap: 12 }}>
          <h2>{t("Worry and body")}</h2>
          <DurationInput key={date} id="worry" label="Time spent worrying today" minutes={r.worryMin} unit={r.worryUnit} noneChip
            onChange={(min, unit) => set((x) => { if (min == null) { delete x.worryMin; delete x.worryUnit; } else { x.worryMin = min; x.worryUnit = unit; } })} />
          {BODY_SYMPTOMS.map(([id, label]) => (
            <MiniLevels key={id} label={label} value={r.body?.[id]} onChange={(v) => set((x) => { const m = setLevel(x.body, id, v); if (m) x.body = m; else delete x.body; })} />
          ))}
          <div className="between small muted"><span>{t("0 not at all")}</span><span>{t("3 a lot")}</span></div>
        </section>
      )}

      {social && (
        <section className="card pad col" style={{ gap: 12 }}>
          <h2>{t("Social situations")}</h2>
          <LevelRow label="Feared situations I faced" levels={["0", "1", "2", "3+"]} value={r.social?.faced} onChange={(v) => set((x) => { x.social = { ...x.social, faced: v ?? undefined }; })} />
          <LevelRow label="Feared situations I avoided" levels={["0", "1", "2", "3+"]} value={r.social?.avoided} onChange={(v) => set((x) => { x.social = { ...x.social, avoided: v ?? undefined }; })} />
          <LevelRow label="Went over it again afterwards" levels={N(4)} value={r.social?.rum} word={(v) => ["not at all", "a little", "quite a bit", "a lot"][v]} onChange={(v) => set((x) => { x.social = { ...x.social, rum: v ?? undefined }; })} />
        </section>
      )}

      <section className="card pad col" style={{ gap: 12 }}>
        <h2>{t("How much it got in the way")}</h2>
        <LevelRow label="Work, study or home" levels={N(5)} value={r.impair?.work} word={(v) => IMPAIR_LEVELS[v]} onChange={(v) => set((x) => { x.impair = { ...x.impair, work: v ?? undefined }; })} />
        <LevelRow label="Social life" levels={N(5)} value={r.impair?.social} word={(v) => IMPAIR_LEVELS[v]} onChange={(v) => set((x) => { x.impair = { ...x.impair, social: v ?? undefined }; })} />
        <StressField r={r} />
      </section>
    </>
  );
}
