/** Settings card: turn the PIN lock on or off, fingerprint, and how soon Mojo locks again. */
import { useEffect, useState } from "react";
import { bioAvailable, makeLock, readLock, registerBio, writeLock } from "../../platform/lock";
import type { LockConfig } from "../../platform/lock";
import { useMojo } from "../../state/store";
import { t } from "../../i18n";

const AFTER: [number, string][] = [[0, "Every time"], [1, "After 1 min"], [5, "After 5 min"], [15, "After 15 min"]];

export function LockSettings() {
  const { data, openSheet } = useMojo();
  const [lock, setLock] = useState<LockConfig | null>(() => readLock());
  const [editing, setEditing] = useState(false);
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [bioOk, setBioOk] = useState(false);
  useEffect(() => { bioAvailable().then(setBioOk); }, []);

  const save = (c: LockConfig | null) => { writeLock(c); setLock(c); };
  const msg = (title: string, text: string) => openSheet({ type: "msg", title, text });

  const savePin = async () => {
    if (!/^\d{4,6}$/.test(p1)) return msg(t("Check the PIN"), t("Use 4 to 6 digits."));
    if (p1 !== p2) return msg(t("PINs don't match"), t("Type the same PIN twice."));
    save(await makeLock(p1, lock?.afterMin ?? 1, lock?.credId));
    setEditing(false); setP1(""); setP2("");
    msg(t("Lock on"), t("Mojo asks for your PIN when you open it. If you forget it, the only way back is restoring your CSV backup, so keep that up to date."));
  };

  const toggleBio = async () => {
    if (!lock) return;
    if (lock.credId) return save({ ...lock, credId: undefined });
    try { save({ ...lock, credId: await registerBio(data.settings.name) }); }
    catch { msg(t("Fingerprint not set up"), t("The phone didn't confirm. You can keep using the PIN.")); }
  };

  const turnOff = () => openSheet({
    type: "confirm", title: t("Turn off the lock?"), text: t("Anyone holding your phone can open Mojo."), confirmLabel: t("Turn off"), danger: true,
    onConfirm: () => save(null),
  });

  return (
    <section className="card pad col" style={{ gap: 12 }}>
      <div className="col"><h2>{t("App lock")}</h2><span className="s13 muted">{lock ? t("On · PIN of {n} digits", { n: lock.len }) + (lock.credId ? ` · ${t("fingerprint")}` : "") : t("Off. Anyone holding your phone can open Mojo.")}</span></div>
      {(editing || !lock) && (editing ? (
        <div className="col" style={{ gap: 8 }}>
          <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={p1} placeholder={t("New PIN (4 to 6 digits)")} aria-label={t("New PIN")} onChange={(e) => setP1(e.target.value.replace(/\D/g, ""))} />
          <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={p2} placeholder={t("Same PIN again")} aria-label={t("Same PIN again")} onChange={(e) => setP2(e.target.value.replace(/\D/g, ""))} />
          <div className="grid2"><button className="btn" onClick={() => { setEditing(false); setP1(""); setP2(""); }}>{t("Cancel")}</button><button className="btn primary" onClick={savePin}>{t("Save PIN")}</button></div>
        </div>
      ) : <button className="btn primary" onClick={() => setEditing(true)}>{t("Set a PIN")}</button>)}
      {lock && !editing && (
        <>
          {bioOk && (
            <div className="between">
              <span style={{ fontWeight: 600 }}>{t("Unlock with fingerprint")}</span>
              <div className="row">
                <button className="chip" aria-pressed={!!lock.credId} onClick={() => !lock.credId && toggleBio()}>{t("Yes")}</button>
                <button className="chip" aria-pressed={!lock.credId} onClick={() => lock.credId && toggleBio()}>{t("No")}</button>
              </div>
            </div>
          )}
          <div className="col" style={{ gap: 6 }}>
            <span className="lab">{t("Lock again when you come back")}</span>
            <div className="seg" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
              {AFTER.map(([v, l]) => <button key={v} aria-pressed={lock.afterMin === v} onClick={() => save({ ...lock, afterMin: v })}>{t(l)}</button>)}
            </div>
          </div>
          <div className="row" style={{ gap: 18 }}>
            <button className="link" onClick={() => setEditing(true)}>{t("Change PIN")}</button>
            <button className="link danger-link" onClick={turnOff}>{t("Turn off lock")}</button>
          </div>
        </>
      )}
      <span className="small muted">{t("The lock keeps others out of the app. It is not encryption, and the PIN is never put in your backup.")}</span>
    </section>
  );
}
