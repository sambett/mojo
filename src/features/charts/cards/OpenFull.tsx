import { Icon } from "../../../ui/Icons";
import { t } from "../../../i18n";

export function OpenFull({ onOpen, label = "Open full screen" }: { onOpen: () => void; label?: string }) {
  return (
    <button className="link" onClick={onOpen} style={{ alignSelf: "flex-end", display: "flex", alignItems: "center", gap: 6 }}>
      {t(label)} <Icon.expand />
    </button>
  );
}
