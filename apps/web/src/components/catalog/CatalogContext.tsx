"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { TemplateMeta } from "@/lib/types";
import { PreviewModal } from "./PreviewModal";

interface CatalogContextValue {
  open: (template: TemplateMeta, opener?: HTMLElement | null) => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function useCatalog(): CatalogContextValue {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return value;
}

/** Owns the single preview modal for every card on the page. */
export function CatalogProvider({ children, related }: { children: React.ReactNode; related: TemplateMeta[] }) {
  const [current, setCurrent] = useState<TemplateMeta | null>(null);
  const [opener, setOpener] = useState<HTMLElement | null>(null);

  const open = useCallback((template: TemplateMeta, from?: HTMLElement | null) => {
    setOpener(from ?? null);
    setCurrent(template);
  }, []);

  const close = useCallback(() => {
    setCurrent(null);
    // Return focus to the card that opened the dialog.
    requestAnimationFrame(() => opener?.focus());
  }, [opener]);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <CatalogContext.Provider value={value}>
      {children}
      {current ? (
        <PreviewModal
          template={current}
          related={related.filter((t) => t.id !== current.id && t.catalog.categories.some((c) => current.catalog.categories.includes(c))).slice(0, 6)}
          onClose={close}
          onSwitch={(t) => setCurrent(t)}
        />
      ) : null}
    </CatalogContext.Provider>
  );
}
