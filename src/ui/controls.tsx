/** Small reusable pieces shared by every screen. */
import type { ReactNode } from "react";
import { Icon } from "./Icons";
import { useMojo } from "../state/store";
import { t } from "../i18n";

export function PageHeader({ title, note, center }: { title?: string; note?: string; center?: ReactNode }) {
  const { setDrawer } = useMojo();
  return (
    <>
      <header className="between">
        <button className="iconbtn" onClick={() => setDrawer(true)} aria-label={t("Open menu")}><Icon.menu /></button>
        {center}
        {note ? <span className="small muted">{note}</span> : center ? <span style={{ width: 48 }} /> : null}
      </header>
      {title ? <h1>{title}</h1> : null}
    </>
  );
}

export function Counter({ label, sub, onMinus, onPlus, minusLabel, plusLabel }: {
  label: ReactNode; sub: string; onMinus: () => void; onPlus: () => void; minusLabel: string; plusLabel: string;
}) {
  return (
    <div className="counter">
      <div className="col"><span style={{ fontWeight: 600 }}>{label}</span><span className="small muted">{sub}</span></div>
      <div className="row">
        <button className="round" onClick={onMinus} aria-label={minusLabel}>−</button>
        <button className="round plus" onClick={onPlus} aria-label={plusLabel}>+</button>
      </div>
    </div>
  );
}

export function Chip({ pressed, onClick, children, check = false }: { pressed: boolean; onClick: () => void; children: ReactNode; check?: boolean }) {
  return (
    <button className="chip" aria-pressed={pressed} onClick={onClick}>
      {check && pressed ? <><Icon.check />{" "}</> : null}{children}
    </button>
  );
}

/** A dropdown-looking button that opens a bottom sheet. */
export function SelectButton({ value, placeholder, onClick, label, icon }: { value?: ReactNode; placeholder: string; onClick: () => void; label: string; icon?: ReactNode }) {
  return (
    <button className="select" onClick={onClick} aria-label={label}>
      {value ? <span>{value}</span> : <span className="ph">{placeholder}</span>}
      {icon ?? <Icon.down />}
    </button>
  );
}

export function Section({ title, summary, open, onToggle, children }: { title: string; summary: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="card sec" data-open={open}>
      <button className="sec-head" onClick={onToggle} aria-expanded={open}>
        <span className="col" style={{ minWidth: 0 }}>
          <span style={{ font: "500 20px Fraunces, Georgia, serif" }}>{title}</span>
          {!open && <span className="small muted">{summary}</span>}
        </span>
        <Icon.chev />
      </button>
      {open && <div className="sec-body">{children}</div>}
    </section>
  );
}
