import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const PAGE_NAV_ACTIONS_ID = "jr-page-nav-actions";

/** Renders page actions (e.g. back link) beside ExitToHomeButton on the same sticky row. */
export function PageNavActions({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setSlot(document.getElementById(PAGE_NAV_ACTIONS_ID));
  }, []);

  if (!slot) return null;
  return createPortal(children, slot);
}
