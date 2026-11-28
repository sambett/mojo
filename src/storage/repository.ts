import type { MojoData } from "../domain/types";

/**
 * Where Mojo keeps its data. Today: the phone's browser storage (localRepository).
 * Later: a database (e.g. Supabase) can implement the same interface without touching the screens.
 */
export interface Repository {
  load(): MojoData;
  save(data: MojoData): boolean; // false if the browser refused to save
}
