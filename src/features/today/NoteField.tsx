import { useState } from "react";
import { t } from "../../i18n";

/** Local state while typing, saved as you type (no re-render jumps). */
export function NoteField({ initial, onChange }: { initial: string; onChange: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return <textarea id="note" rows={3} value={v} placeholder={t("Anything worth remembering. Use the keyboard mic to speak.")} onChange={(e) => { setV(e.target.value); onChange(e.target.value); }} />;
}
