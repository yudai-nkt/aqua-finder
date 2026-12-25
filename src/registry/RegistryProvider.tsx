"use client";

import {
  createContext,
  startTransition,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { registryUrl } from "./config.ts";
import { HttpError } from "./errorMessage.ts";
import { streamPackageBatches } from "./stream.ts";
import type { Package } from "./types.ts";
import { yieldToMain } from "./yieldToMain.ts";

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

    (async () => {
      const loaded: Package[] = [];
      try {
        const res = await fetch(registryUrl(), { signal });
        if (!res.ok || !res.body) throw new HttpError(res.status);
        // One transition per network chunk: the browser decides the batch size, not this app.
        for await (const batch of streamPackageBatches(res.body, {
          yieldBetweenEntries: yieldToMain,
        })) {
          if (signal.aborted) return;
          loaded.push(...batch);
          startTransition(() => setPackages((prev) => [...prev, ...batch]));
          await yieldToMain();
        }
        if (signal.aborted) return;
        startTransition(() => setStatus("done"));
        attempt.resolve(loaded);
      } catch (e) {
        if (signal.aborted) return;
        setError(e);
        setStatus("error");
        attempt.reject(e);
      }
    })();

    return () => controller.abort();
  }, [attempt]);

  const value = useMemo<Registry>(
    () => ({
      packages,
      status,
      error,
      complete: attempt.promise,
      retry: () => setAttempt(newAttempt()),
    }),
    [packages, status, error, attempt],
  );
  return <RegistryContext value={value}>{children}</RegistryContext>;
}

export function useRegistry(): Registry {
  const registry = use(RegistryContext);
  if (!registry) throw new Error("useRegistry must be used inside <RegistryProvider>");
  return registry;
}
