/**
 * A settings card that folds: title and a one-line status when closed, the full card when open.
 * Closed by default; wrap a screen in <FoldsOpen> to show every card open (the first-launch setup does).
 */
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { Section } from "./controls";

const OpenByDefault = createContext(false);
export const FoldsOpen = ({ children }: { children: ReactNode }) => <OpenByDefault.Provider value>{children}</OpenByDefault.Provider>;

export function Fold({ title, summary = "", children }: { title: string; summary?: string; children: ReactNode }) {
  const [open, setOpen] = useState(useContext(OpenByDefault));
  return <Section title={title} summary={summary} open={open} onToggle={() => setOpen((o) => !o)}>{children}</Section>;
}
