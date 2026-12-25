"use client";

import { createContext, startTransition, use, useEffect, useState, type ReactNode } from "react";
import { loadRegistry } from "./loadRegistry.ts";
import type { Package } from "./types.ts";

export type RegistryStatus = "loading" | "done" | "error";

export type Registry = {
  packages: readonly Package[];
  status: RegistryStatus;
  error: unknown;
  /** Resolves with every package once the whole registry has loaded; rejects on a load error. */
  complete: Promise<readonly Package[]>;
  retry: () => void;
};

const RegistryContext = createContext<Registry | null>(null);

type Attempt = PromiseWithResolvers<readonly Package[]>;

function newAttempt(): Attempt {
  const attempt = Promise.withResolvers<readonly Package[]>();
  // Rejections are surfaced through `status`; don't report them as unhandled.
  attempt.promise.catch(() => {});
  return attempt;
}

export function RegistryProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(newAttempt);
  const [packages, setPackages] = useState<readonly Package[]>([]);
  const [status, setStatus] = useState<RegistryStatus>("loading");
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setPackages([]);
    setStatus("loading");
    setError(null);

    loadRegistry({
      signal,
      onBatch: (batch) => startTransition(() => setPackages((prev) => [...prev, ...batch])),
    }).then(
      (all) => {
        if (!all) return;
        startTransition(() => setStatus("done"));
        attempt.resolve(all);
      },
      (e: unknown) => {
        if (signal.aborted) return;
        setError(e);
        setStatus("error");
        attempt.reject(e);
      },
    );

    return () => controller.abort();
  }, [attempt]);

  const value: Registry = {
    packages,
    status,
    error,
    complete: attempt.promise,
    retry: () => setAttempt(newAttempt()),
  };
  return <RegistryContext value={value}>{children}</RegistryContext>;
}

export function useRegistry(): Registry {
  const registry = use(RegistryContext);
  if (!registry) throw new Error("useRegistry must be used inside <RegistryProvider>");
  return registry;
}
