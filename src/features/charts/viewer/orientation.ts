/** Ask the phone to turn the screen sideways (works in the installed app on Android). Returns true when it worked. */
export async function goLandscape(on: boolean): Promise<boolean> {
  try {
    const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (on) {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      await so.lock?.("landscape");
      return true;
    }
    so.unlock?.();
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch { /* not supported here: the user can still rotate the phone */ }
  return false;
}
