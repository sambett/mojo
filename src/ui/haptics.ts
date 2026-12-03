/** A short vibration on every button tap (Android). Turned off in Settings, or by phones that don't support it. */
import { useEffect } from "react";

export const TAP_MS = 8; // length of the tap buzz; keep it short so it feels like a click, not an alert

export function useHaptics(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("button,a.btn,a[href]");
      if (!el || (el as HTMLButtonElement).disabled) return;
      try { navigator.vibrate?.(TAP_MS); } catch { /* not supported */ }
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [on]);
}
