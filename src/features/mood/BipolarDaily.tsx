/** Bipolar daily items next to the life chart: irritability, activation (folded), unusual experiences. */
import { useState } from "react";
import { ACTIVATION, IRRIT_LEVELS, setLevel } from "../../domain/bipolar";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Icon } from "../../ui/Icons";
import { LevelRow, MiniLevels } from "../shared/LevelRow";
import { YesNo } from "../shared/YesNo";
import { t } from "../../i18n";

export function BipolarDaily({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const logged = Object.keys(r.act ?? {}).length;
  const raised = Object.values(r.act ?? {}).filter((v) => v > 0).length;
  const [open, setOpen] = useState(logged > 0);
  return (
    <section className="card pad col" style={{ gap: 14 }}>
      <LevelRow label="Irritable" levels={[0, 1, 2, 3]} value={r.irrit} word={(v) => IRRIT_LEVELS[v]}
        onChange={(v) => mutateDay(date, (x) => { if (v == null) delete x.irrit; else x.irrit = v; })} />
      <div className="col" style={{ gap: 6, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
        <button className="between" onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ border: 0, background: "none", padding: 0, minHeight: 44, textAlign: "left" }}>
          <span className="col"><span style={{ fontWeight: 600 }}>{t("Sped up today?")}</span>
            <span className="small muted">{logged ? t("{n} of {m} above 0", { n: raised, m: ACTIVATION.length }) : t("Racing thoughts, talking, plans, restless, spending, risks · 0–3")}</span></span>
          <span style={{ transform: open ? "rotate(180deg)" : undefined, display: "flex" }}><Icon.down /></span>
        </button>
        {open && <>
          {ACTIVATION.map(([id, label]) => (
            <MiniLevels key={id} label={label} value={r.act?.[id]} onChange={(v) => mutateDay(date, (x) => { const m = setLevel(x.act, id, v); if (m) x.act = m; else delete x.act; })} />
          ))}
          <div className="between small muted"><span>{t("0 not at all")}</span><span>{t("3 a lot")}</span></div>
          <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { x.act = Object.fromEntries(ACTIVATION.map(([id]) => [id, 0])); })}>{t("All 0 today")}</button>
        </>}
      </div>
      <div className="col" style={{ gap: 4, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
        <YesNo label="Unusual experiences?" value={r.unusualExp} onChange={(v) => mutateDay(date, (x) => { if (v == null) delete x.unusualExp; else x.unusualExp = v; })} />
        <span className="small muted">{t("Seeing or hearing things others don't, or beliefs or suspicions that felt unusual. Only you and your doctor see this.")}</span>
      </div>
    </section>
  );
}
