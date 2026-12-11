import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { addDays, nowHM, today, fmtDate } from "../domain/dates";
import type { DayRecord, MojoData, Settings } from "../domain/types";
import type { RestoreResult } from "../domain/backup";
import { localRepository, normalize, requestPersistentStorage } from "../storage/localRepository";
import { snapshot } from "../platform/snapshots";
import { stamp } from "../domain/signals";
import type { Repository } from "../storage/repository";

export type Route = "today" | "mood" | "anxiety" | "send" | "history" | "charts" | "visit" | "meds" | "weight" | "labs" | "scales" | "settings";
export const ROUTES: Route[] = ["today", "mood", "anxiety", "send", "history", "charts", "visit", "meds", "weight", "labs", "scales", "settings"];

export interface ListOption<T = string | number> { value: T; label: string; hint?: string }
export type SheetState =
  | { type: "time"; title: string; value: string; onSave: (t: string) => void; onClear?: () => void }
  | { type: "list"; title: string; sub?: string; options: ListOption[]; value: string | number | undefined; onPick: (v: string | number) => void; confirmLabel?: string }
  | { type: "calendar"; value?: string; onPick?: (d: string) => void; title?: string; future?: boolean }
  | { type: "note" }
  | { type: "msg"; title: string; text: string }
  | { type: "confirm"; title: string; text?: string; confirmLabel: string; danger?: boolean; onConfirm: () => void };

interface Toast { text: string; date: string; before: DayRecord | null }

interface Store {
  data: MojoData;
  storageOk: boolean;
  route: Route;
  date: string;
  setDate: (d: string) => void;
  drawer: boolean;
  setDrawer: (v: boolean) => void;
  sheet: SheetState | null;
  openSheet: (s: SheetState | null) => void;
  toast: Toast | null;
  undo: () => void;
  /** Change one day. Marks it "not sent". New days older than yesterday are tagged "recalled". */
  mutateDay: (date: string, fn: (r: DayRecord) => void, toastText?: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setSleepingRow: (d: string | null) => void;
  markSent: (dates: string[]) => void;
  setLastBackup: (d: string) => void;
  mergeRestore: (res: RestoreResult) => void;
  /** Mark days to be tagged [recalled] when first filled in (from the gap check). */
  recallOnFill: (dates: string[]) => void;
  /** Put back a whole earlier copy (from the automatic daily snapshots). */
  replaceAll: (d: unknown) => void;
  /** Change anything else (prescriptions, weights...) in one step. */
  updateData: (fn: (d: MojoData) => void) => void;
  /** Row that night-time taps (pee, wake-ups) go to: the sleeping row while in bed, else the viewed day. */
  activeRow: () => string;
  whenLabel: (d: string) => string;
}

const Ctx = createContext<Store | null>(null);

function readRoute(): Route {
  const h = window.location.hash.replace("#", "") as Route;
  return ROUTES.includes(h) ? h : "today";
}

export function MojoProvider({ children, repo = localRepository }: { children: ReactNode; repo?: Repository }) {
  const [data, setData] = useState<MojoData>(() => repo.load());
  const [storageOk, setStorageOk] = useState(true);
  const [route, setRoute] = useState<Route>(readRoute);
  const [date, setDate] = useState<string>(() => today());
  const [drawer, setDrawer] = useState(false);
  const [sheet, openSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  // Days opened from the "you haven't logged" check: tagged [recalled] on their first entry, even yesterday.
  const recallRef = useRef<Set<string>>(new Set());

  useEffect(() => { requestPersistentStorage(); void snapshot(dataRef.current, today(), true); }, []);
  useEffect(() => {
    const onHash = () => { setRoute(readRoute()); setDrawer(false); openSheet(null); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Latest data, readable synchronously so quick successive taps never lose an update.
  const dataRef = useRef<MojoData>(data);
  const commit = useCallback((next: MojoData) => {
    dataRef.current = next;
    setData(next);
    setStorageOk(repo.save(next));
    void snapshot(next, today());
  }, [repo]);

  const showToast = useCallback((t: Toast) => {
    setToast(t);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
    try { navigator.vibrate?.(12); } catch { /* not supported */ }
  }, []);

  const whenLabel = useCallback((d: string) => (d === today() ? nowHM() : fmtDate(d, { weekday: "short", day: "numeric", month: "short" })), []);

  const mutateDay = useCallback((d: string, fn: (r: DayRecord) => void, toastText?: string) => {
    const prev = dataRef.current;
    const before = prev.days[d] ? structuredClone(prev.days[d]) : null;
    const r: DayRecord = structuredClone(prev.days[d] ?? {});
    fn(r);
    stamp(r);
    if (!before && (d < addDays(today(), -1) || recallRef.current.has(d)) && r.recalled === undefined) r.recalled = true;
    r.sent = false;
    r.updated = Date.now();
    commit({ ...prev, days: { ...prev.days, [d]: r } });
    if (toastText) showToast({ text: toastText, date: d, before });
  }, [commit, showToast]);

  const undo = useCallback(() => {
    if (!toast) return;
    window.clearTimeout(toastTimer.current);
    const cur = dataRef.current;
    const days = { ...cur.days };
    if (toast.before === null) delete days[toast.date];
    else days[toast.date] = toast.before;
    commit({ ...cur, days });
    setToast(null);
  }, [toast, commit]);

  const value = useMemo<Store>(() => ({
    data, storageOk, route, date, setDate, drawer, setDrawer, sheet, openSheet, toast, undo, mutateDay,
    updateSettings: (patch) => { const c = dataRef.current; commit({ ...c, settings: { ...c.settings, ...patch } }); },
    setSleepingRow: (d) => commit({ ...dataRef.current, sleepingRow: d }),
    markSent: (dates) => {
      const c = dataRef.current;
      const days = { ...c.days };
      dates.forEach((d) => { if (days[d]) days[d] = { ...days[d], sent: true }; });
      commit({ ...c, days });
    },
    setLastBackup: (d) => commit({ ...dataRef.current, lastBackup: d }),
    mergeRestore: (res) => {
      const c = dataRef.current;
      const byId = <T extends { id: string }>(a: T[], b: T[]) => { const m = new Map(a.map((x) => [x.id, x])); b.forEach((x) => m.set(x.id, x)); return Array.from(m.values()); };
      commit({ ...c, days: { ...c.days, ...res.days }, settings: res.settings ?? c.settings,
        prescriptions: byId(c.prescriptions, res.prescriptions), weights: byId(c.weights, res.weights), helped: { ...c.helped, ...res.helped },
        medNotes: { ...c.medNotes, ...res.medNotes }, scales: byId(c.scales, res.scales), labs: byId(c.labs, res.labs) });
    },
    recallOnFill: (dates) => { dates.forEach((d) => recallRef.current.add(d)); },
    replaceAll: (d) => commit(normalize(d)),
    updateData: (fn) => { const next = structuredClone(dataRef.current); fn(next); commit(next); },
    activeRow: () => data.sleepingRow ?? date,
    whenLabel,
  }), [data, storageOk, route, date, drawer, sheet, toast, undo, mutateDay, commit, whenLabel]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMojo(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useMojo must be used inside MojoProvider");
  return s;
}
