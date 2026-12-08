/** Body checks for lithium and other mood stabilisers, 0..3 each, folded under water and peeing. */
import { useState } from "react";
import { LITHIUM_CHECKS, setLevel } from "../../domain/bipolar";
import type { DayRecord } from "../../domain/types";
import { useMojo } from "../../state/store";
import { Icon } from "../../ui/Icons";
import { MiniLevels } from "../shared/LevelRow";
import { t } from "../../i18n";

export function LithiumChecks({ r }: { r: DayRecord }) {
  const { date, mutateDay } = useMojo();
  const logged = Object.keys(r.fx ?? {}).length;
  const [open, setOpen] = useState(false);
  const any = Object.entries(r.fx ?? {}).filter(([, v]) => v > 0).map(([k]) => t(LITHIUM_CHECKS.find(([id]) => id === k)?.[1] ?? k).toLowerCase());
  return (
    <div className="col" style={{ gap: 6, borderTop: "1px solid var(--divider)", paddingTop: 8 }}>
      <button className="between" onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ border: 0, background: "none", padding: 0, minHeight: 48, textAlign: "left" }}>
        <span className="col"><span style={{ fontWeight: 600 }}>{t("Body checks")}</span>
          <span className="small muted">{logged ? (any.length ? any.join(", ") : t("all 0 today")) : t("Thirst, tremor, stomach, unsteady · 0–3")}</span></span>
        <span style={{ transform: open ? "rotate(180deg)" : undefined, display: "flex" }}><Icon.down /></span>
      </button>
      {open && <>
        {LITHIUM_CHECKS.map(([id, label]) => (
          <MiniLevels key={id} label={label} value={r.fx?.[id]} onChange={(v) => mutateDay(date, (x) => { const m = setLevel(x.fx, id, v); if (m) x.fx = m; else delete x.fx; })} />
        ))}
        <div className="between small muted"><span>{t("0 not at all")}</span><span>{t("3 a lot")}</span></div>
        <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => mutateDay(date, (x) => { x.fx = Object.fromEntries(LITHIUM_CHECKS.map(([id]) => [id, 0])); })}>{t("All 0 today")}</button>
      </>}
    </div>
  );
}
