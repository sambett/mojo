/** The frame of every full-screen chart: close, title and rotate. What goes inside is up to the caller. */
import type { ReactNode } from "react";
import { t } from "../../../i18n";
import { Icon } from "../../../ui/Icons";
import { useFullScreen } from "./useFullScreen";

export function FullScreen({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { landscape, toggleLandscape } = useFullScreen(onClose);
  return (
    <div className="viewer" role="dialog" aria-label={`${title}, ${t("full screen")}`}>
      <header className="between" style={{ gap: 8 }}>
        <button className="iconbtn" onClick={() => history.back()} aria-label={t("Close full screen chart")}><Icon.x /></button>
        <h2 style={{ flex: 1, minWidth: 0 }}>{title}</h2>
        <button className="iconbtn" onClick={toggleLandscape} aria-pressed={landscape} aria-label={t("Turn the chart sideways")}><Icon.rotate /></button>
      </header>
      {children}
    </div>
  );
}
