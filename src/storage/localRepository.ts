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

export const localRepository: Repository = {
  load() {
    const data = emptyData();
    const st = storage();
    if (!st) return data;
    try {
      const raw = st.getItem(STORAGE_KEY);
      if (!raw) return data;
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        data.days = o.days ?? {};
        data.sleepingRow = o.sleepingRow ?? null;
        data.lastBackup = o.lastBackup ?? "";
        data.prescriptions = Array.isArray(o.prescriptions) ? o.prescriptions : [];
        data.helped = o.helped ?? {};
        data.weights = Array.isArray(o.weights) ? o.weights : [];
        data.settings = {
          ...DEFAULT_SETTINGS,
          ...(o.settings ?? {}),
          mealPills: { ...DEFAULT_SETTINGS.mealPills, ...(o.settings?.mealPills ?? {}) },
        };
      }
    } catch {
      /* corrupted storage: start clean rather than crash */
    }
    return data;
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
