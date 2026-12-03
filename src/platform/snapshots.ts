/**
 * Automatic copies on this phone: one snapshot per day of everything in Mojo, kept for 14 days,
 * in IndexedDB (separate from the main storage). Protects against a bad edit or a wiped entry.
 * It does not protect against losing the phone: that's what the CSV backup to Drive is for.
 */
import type { MojoData } from "../domain/types";

const DB = "mojo-snapshots";
const STORE = "daily";
export const KEEP_DAYS = 14;
const EVERY_MS = 5 * 60_000; // at most one write every 5 minutes

let lastWrite = 0;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no-indexeddb"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(req.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  }));
}

/** Saves today's snapshot (overwriting earlier ones from today) and drops copies older than 14 days. Never throws. */
export async function snapshot(data: MojoData, day: string, force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastWrite < EVERY_MS) return;
  lastWrite = now;
  try {
    // Never replace today's copy with a smaller one (e.g. right after storage was wiped).
    const prev = await readSnapshot(day);
    if (prev && size(prev) > size(data)) return;
    await tx("readwrite", (s) => s.put(JSON.stringify(data), day));
    const keys = (await tx("readonly", (s) => s.getAllKeys())) as string[];
    const old = keys.sort().slice(0, Math.max(0, keys.length - KEEP_DAYS));
    for (const k of old) await tx("readwrite", (s) => s.delete(k));
  } catch { /* storage not available: the CSV backup still works */ }
}

const size = (d: Partial<MojoData>) => Object.keys(d.days ?? {}).length + (d.prescriptions?.length ?? 0) + (d.weights?.length ?? 0) + (d.scales?.length ?? 0);

export interface SnapshotInfo { day: string; days: number; prescriptions: number; weights: number }

export async function listSnapshots(): Promise<SnapshotInfo[]> {
  try {
    const keys = ((await tx("readonly", (s) => s.getAllKeys())) as string[]).sort().reverse();
    const out: SnapshotInfo[] = [];
    for (const k of keys) {
      const d = await readSnapshot(k);
      if (d) out.push({ day: k, days: Object.keys(d.days ?? {}).length, prescriptions: d.prescriptions?.length ?? 0, weights: d.weights?.length ?? 0 });
    }
    return out;
  } catch { return []; }
}

export async function readSnapshot(day: string): Promise<MojoData | null> {
  try {
    const raw = await tx("readonly", (s) => s.get(day));
    return raw ? (JSON.parse(raw as string) as MojoData) : null;
  } catch { return null; }
}
