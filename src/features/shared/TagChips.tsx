/** Multi-select chips from an [id, label] list. Tapping toggles; an empty choice is saved as "not logged". */
import { Chip } from "../../ui/controls";
import { t } from "../../i18n";

export function TagChips({ label, options, value, onChange, hint }: {
  label: string; options: [string, string][]; value: string[] | undefined; onChange: (v: string[] | undefined) => void; hint?: string;
}) {
  const cur = value ?? [];
  const toggle = (id: string) => {
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    onChange(next.length ? next : undefined);
  };
  return (
    <div className="col" style={{ gap: 8 }}>
      <span className="lab">{t(label)}</span>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        {options.map(([id, l]) => <Chip key={id} check pressed={cur.includes(id)} onClick={() => toggle(id)}>{t(l)}</Chip>)}
      </div>
      {hint && <span className="small muted">{t(hint)}</span>}
    </div>
  );
}
