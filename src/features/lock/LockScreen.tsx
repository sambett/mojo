/** Shown instead of Mojo while it's locked: PIN keypad, plus fingerprint if set up. */
import { useEffect, useState } from "react";
import { checkPin, MAX_TRIES, verifyBio, WAIT_SECONDS, wipeAll } from "../../platform/lock";
import type { LockConfig } from "../../platform/lock";
import { useMojo } from "../../state/store";
import { periodOf } from "../../domain/greeting";
import { Avatar } from "../../ui/Avatar";
import { moColor } from "../../theme/palette";
import { t } from "../../i18n";

export function LockScreen({ config, onUnlock }: { config: LockConfig; onUnlock: () => void }) {
  const { data, openSheet } = useMojo();
  const [pin, setPin] = useState("");
  const [tries, setTries] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [msg, setMsg] = useState("");
  const [, tick] = useState(0);
  const waiting = waitUntil > Date.now();

  const bio = async () => { if (config.credId && (await verifyBio(config.credId))) onUnlock(); };
  useEffect(() => { if (config.credId) void bio(); /* ask for the fingerprint right away */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!waiting) return; const id = window.setInterval(() => tick((x) => x + 1), 1000); return () => window.clearInterval(id); }, [waiting]);

  const press = async (d: string) => {
    if (waiting) return;
    const next = (pin + d).slice(0, config.len);
    setPin(next);
    setMsg("");
    if (next.length < config.len) return;
    if (await checkPin(config, next)) return onUnlock();
    const n = tries + 1;
    setTries(n);
    setPin("");
    try { navigator.vibrate?.([30, 40, 30]); } catch { /* not supported */ }
    if (n % MAX_TRIES === 0) { setWaitUntil(Date.now() + WAIT_SECONDS * 1000); setMsg(t("Too many tries. Wait {n} seconds.", { n: WAIT_SECONDS })); }
    else setMsg(t("Wrong PIN"));
  };

  const forgot = () => openSheet({
    type: "confirm", danger: true, confirmLabel: t("Erase and start again"),
    title: t("Forgot your PIN?"),
    text: t("The only way in is to erase Mojo from this phone (entries, automatic copies and the lock), then restore your latest CSV backup from Google Drive in Settings."),
    onConfirm: async () => { await wipeAll(); window.location.reload(); },
  });

  const left = Math.ceil((waitUntil - Date.now()) / 1000);
  return (
    <main className="welcome lock" aria-label={t("Mojo is locked")}>
      <span className="welcome-brand">Mojo</span>
      <div className="welcome-mid" style={{ gap: 14 }}>
        <Avatar color={moColor(data.settings)} look={data.settings.avatarStyle} period={periodOf(new Date())} size={96} />
        <h1 className="welcome-hi" style={{ fontSize: 26 }}>{t("Enter your PIN")}</h1>
        <div className="pin-dots" aria-label={t("{n} of {m} digits", { n: pin.length, m: config.len })}>
          {Array.from({ length: config.len }, (_, i) => <i key={i} className={i < pin.length ? "on" : ""} />)}
        </div>
        <p className="s13" style={{ minHeight: 20, color: "var(--warn)", margin: 0 }} role="alert">{waiting ? t("Too many tries. Wait {n} seconds.", { n: left }) : msg}</p>
        <div className="keypad" dir="ltr">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} className="key" disabled={waiting} onClick={() => press(d)}>{d}</button>)}
          {config.credId ? <button className="key small" onClick={bio} aria-label={t("Use fingerprint")}>{fingerprint}</button> : <span />}
          <button className="key" disabled={waiting} onClick={() => press("0")}>0</button>
          <button className="key small" onClick={() => setPin((p) => p.slice(0, -1))} aria-label={t("Delete a digit")}>⌫</button>
        </div>
      </div>
      <button className="linkbtn" onClick={forgot}>{t("Forgot PIN?")}</button>
    </main>
  );
}

const fingerprint = (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M7 4.5A9 9 0 0 1 20.5 12M4 9.5A9 9 0 0 0 3.5 12M12 6.5a5.5 5.5 0 0 1 5.5 5.5c0 2.5-.4 4.6-1.1 6.4M6.6 10.6A5.5 5.5 0 0 0 6.5 12c0 3.2-.6 5-1.5 6.6M12 10a2 2 0 0 1 2 2c0 3.8-1 6.6-2.5 8.6M10 12c0 2.6-.6 4.7-1.6 6.5" />
  </svg>
);
