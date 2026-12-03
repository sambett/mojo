/**
 * Check-ins shared by mood and anxiety: one tap logs how you feel now.
 * Taps within `windowMin` minutes edit the latest check-in; later taps start a new one.
 */
export const EDIT_WINDOW_MIN = 120;

const toM = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Index of the check-in a tap should edit, or -1 to start a new one. */
export function checkToEdit(checks: { t: string }[] | undefined, now: string, windowMin = EDIT_WINDOW_MIN): number {
  if (!checks?.length) return -1;
  const last = checks.length - 1;
  const age = toM(now) - toM(checks[last].t);
  return age >= 0 && age < windowMin ? last : -1;
}

export const byTime = <T extends { t: string }>(list: T[]) => [...list].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
