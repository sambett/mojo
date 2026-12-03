/**
 * App lock: a PIN, and optionally the phone's fingerprint / face unlock (WebAuthn, platform authenticator).
 * Kept in its own storage key, NOT in the CSV backup, so a backup never carries your PIN.
 * This is a screen lock: it stops someone who picks up your phone from opening Mojo. It does not encrypt the data.
 */
const KEY = "mojo.lock";

export interface LockConfig {
  salt: string;
  hash: string; // SHA-256 of salt + PIN
  len: number; // PIN length (4..6), so the keypad checks as soon as it's complete
  credId?: string; // fingerprint credential (base64url)
  afterMin: number; // lock again after this many minutes in the background (0 = every time)
}

export const MAX_TRIES = 5;
export const WAIT_SECONDS = 30;

export function readLock(): LockConfig | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return o && o.hash && o.salt ? o : null;
  } catch { return null; }
}

export function writeLock(c: LockConfig | null) {
  try {
    if (c) localStorage.setItem(KEY, JSON.stringify(c));
    else localStorage.removeItem(KEY);
  } catch { /* not saved */ }
}

const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export async function hashPin(pin: string, salt: string): Promise<string> {
  return b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin)));
}

export async function makeLock(pin: string, afterMin: number, credId?: string): Promise<LockConfig> {
  const salt = b64(rand(16).buffer);
  return { salt, hash: await hashPin(pin, salt), len: pin.length, credId, afterMin };
}

export async function checkPin(c: LockConfig, pin: string): Promise<boolean> {
  return (await hashPin(pin, c.salt)) === c.hash;
}

export async function bioAvailable(): Promise<boolean> {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch { return false; }
}

/** Registers this phone's fingerprint / face unlock for Mojo. Returns the credential id. */
export async function registerBio(name: string): Promise<string> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { name: "Mojo" },
      user: { id: rand(16), name: name || "mojo", displayName: name || "Mojo" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("no-credential");
  return b64(cred.rawId);
}

/** Asks for the fingerprint. Resolves true when the phone confirmed it's you. */
export async function verifyBio(credId: string): Promise<boolean> {
  try {
    const a = await navigator.credentials.get({
      publicKey: { challenge: rand(32), allowCredentials: [{ type: "public-key", id: unb64(credId) }], userVerification: "required", timeout: 60_000 },
    });
    return !!a;
  } catch { return false; }
}

/** "Forgot PIN": wipes Mojo from this phone (data, automatic copies and lock). Restore from your Drive CSV afterwards. */
export async function wipeAll(): Promise<void> {
  try { localStorage.removeItem("mojo.v1"); localStorage.removeItem(KEY); } catch { /* ignore */ }
  await new Promise<void>((res) => { try { const r = indexedDB.deleteDatabase("mojo-snapshots"); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch { res(); } });
}
