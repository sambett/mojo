import { DEFAULT_SETTINGS, emptyData } from "../domain/types";
import type { MojoData } from "../domain/types";
import type { Repository } from "./repository";

/** Same key as the first single-file version, so nothing logged before the update is lost. */
export const STORAGE_KEY = "mojo.v1";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Fills in anything missing, so data saved by an older Mojo (or a snapshot) loads cleanly. */
export function normalize(o: unknown): MojoData {
  const data = emptyData();
  if (o && typeof o === "object") fill(data, o as Partial<MojoData>);
  return data;
}

function fill(data: MojoData, o: Partial<MojoData>) {
  data.days = o.days ?? {};
  data.sleepingRow = o.sleepingRow ?? null;
  data.lastBackup = o.lastBackup ?? "";
  data.prescriptions = Array.isArray(o.prescriptions) ? o.prescriptions : [];
  data.helped = o.helped ?? {};
  data.weights = Array.isArray(o.weights) ? o.weights : [];
  data.medNotes = o.medNotes && typeof o.medNotes === "object" ? o.medNotes : {};
  data.scales = Array.isArray(o.scales) ? o.scales : [];
  data.labs = Array.isArray(o.labs) ? o.labs : [];
  data.settings = {
    ...DEFAULT_SETTINGS,
    ...(o.settings ?? {}),
    mealPills: { ...DEFAULT_SETTINGS.mealPills, ...(o.settings?.mealPills ?? {}) },
  };
}

export const localRepository: Repository = {
  load() {
    const st = storage();
    if (!st) return emptyData();
    try {
      const raw = st.getItem(STORAGE_KEY);
      return raw ? normalize(JSON.parse(raw)) : emptyData();
    } catch {
      return emptyData(); // corrupted storage: start clean rather than crash (the daily snapshots can bring it back)
    }
  },
  save(data: MojoData) {
    const st = storage();
    if (!st) return false;
    try {
      st.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },
};

/** Ask Android not to clear Mojo's storage when space runs low. */
export function requestPersistentStorage(): void {
  try {
    navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
}
