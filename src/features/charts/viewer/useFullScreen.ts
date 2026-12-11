/** Behaviour every full-screen view shares: the phone's back button closes it, and leaving puts the screen upright again. */
import { useEffect, useState } from "react";
import { goLandscape } from "./orientation";

export function useFullScreen(onClose: () => void) {
  const [landscape, setLandscape] = useState(false);
  useEffect(() => {
    history.pushState({ mojoChart: true }, "");
    const onPop = () => onClose();
    window.addEventListener("popstate", onPop);
    return () => { window.removeEventListener("popstate", onPop); goLandscape(false); };
  }, [onClose]);
  const toggleLandscape = async () => setLandscape(await goLandscape(!landscape));
  return { landscape, toggleLandscape };
}
