/**
 * Makes any chart expandable: wrap a card in <Expandable title="…"> and it can open full screen (with rotate),
 * showing the same card at full width. Cards don't need to know: ChartCard and the other card frames call
 * `useExpand()` to show the "Open full screen" link inside the inline version and to hide it inside the full-screen one.
 */
import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { FullScreen } from "./FullScreen";

interface ExpandState { expanded: boolean; open?: () => void }
const Ctx = createContext<ExpandState>({ expanded: false });

/** `expanded`: this card is the full-screen copy. `open`: opens it (absent when the card can't be expanded here). */
export const useExpand = () => useContext(Ctx);

export function Expandable({ title, children }: { title: string; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Ctx.Provider value={{ expanded: false, open }}>{children}</Ctx.Provider>
      {isOpen && (
        <FullScreen title={title} onClose={close}>
          <Ctx.Provider value={{ expanded: true }}>{children}</Ctx.Provider>
        </FullScreen>
      )}
    </>
  );
}
