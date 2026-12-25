"use client";

import { createContext, startTransition, use, useEffect, useState, type ReactNode } from "react";
import { registryStore, type RegistrySnapshot, type RegistryStore } from "./store.ts";

export type { RegistryStatus } from "./store.ts";

export type Registry = RegistrySnapshot & Pick<RegistryStore, "retry" | "isLoadFailure">;

const RegistryContext = createContext<Registry | null>(null);

export function RegistryProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(registryStore.getSnapshot);

  useEffect(() => {
    // Not useSyncExternalStore: its updates are synchronous. Arriving data is a transition, so
    // typing stays responsive and React decides how many batches to commit at once.
    const sync = () => startTransition(() => setSnapshot(registryStore.getSnapshot()));
    const unsubscribe = registryStore.subscribe(sync);
    // Catch up on anything that changed between the render and this subscription.
    sync();
    return unsubscribe;
  }, []);

  const value: Registry = {
    ...snapshot,
    retry: registryStore.retry,
    isLoadFailure: registryStore.isLoadFailure,
  };
  return <RegistryContext value={value}>{children}</RegistryContext>;
}

export function useRegistry(): Registry {
  const registry = use(RegistryContext);
  if (!registry) throw new Error("useRegistry must be used inside <RegistryProvider>");
  return registry;
}
