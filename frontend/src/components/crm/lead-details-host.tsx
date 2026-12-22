import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LeadDetailSheet } from "./lead-detail-sheet";

/**
 * One lead details popup for the whole app.
 *
 * Any screen can call `openLead(recordId)` to slide the same right-side lead
 * panel over the current page. The sheet is mounted only while open, so no
 * lead data is fetched on pages where the user never opens a lead.
 *
 * The open/close signal lives on a global singleton instead of React context:
 * during Vite HMR a provider and a consumer can briefly resolve two copies of
 * this module, which turns context into two unrelated objects and makes every
 * consumer throw "must be used inside LeadDetailsProvider". A global store
 * keeps both copies talking to the same mounted sheet.
 */
type LeadDetailsListener = (recordId: string | null) => void;

type LeadDetailsStore = {
  recordId: string | null;
  listeners: Set<LeadDetailsListener>;
  openLead: (recordId: string) => void;
  closeLead: () => void;
};

const STORE_KEY = "__travlLeadDetailsStore__";

function getStore(): LeadDetailsStore {
  const host = globalThis as typeof globalThis & {
    [STORE_KEY]?: LeadDetailsStore;
  };
  const existing = host[STORE_KEY];
  if (existing) return existing;
  const listeners = new Set<LeadDetailsListener>();
  const store: LeadDetailsStore = {
    recordId: null,
    listeners,
    openLead: (recordId) => {
      store.recordId = recordId;
      for (const listener of listeners) listener(recordId);
    },
    closeLead: () => {
      store.recordId = null;
      for (const listener of listeners) listener(null);
    },
  };
  host[STORE_KEY] = store;
  return store;
}

export function LeadDetailsProvider({ children }: { children: ReactNode }) {
  const store = getStore();
  const [recordId, setRecordId] = useState<string | null>(store.recordId);

  useEffect(() => {
    store.listeners.add(setRecordId);
    setRecordId(store.recordId);
    return () => {
      store.listeners.delete(setRecordId);
    };
  }, [store]);

  return (
    <>
      {children}
      {recordId && (
        <LeadDetailSheet
          open
          recordId={recordId}
          onOpenChange={(open) => {
            if (!open) store.closeLead();
          }}
          onOpenLead={(id) => store.openLead(id)}
        />
      )}
    </>
  );
}

export function useLeadDetails(): {
  openLead: (recordId: string) => void;
  closeLead: () => void;
} {
  const store = getStore();
  return useMemo(
    () => ({ openLead: store.openLead, closeLead: store.closeLead }),
    [store],
  );
}
