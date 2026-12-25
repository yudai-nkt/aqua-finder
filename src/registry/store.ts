import { loadRegistry } from "./loadRegistry.ts";
import type { Package } from "./types.ts";

export type RegistryStatus = "loading" | "done" | "error";

export type RegistrySnapshot = {
  packages: readonly Package[];
  status: RegistryStatus;
  error: unknown;
  /** Resolves with every package once this attempt has loaded; rejects on its load error. */
  complete: Promise<readonly Package[]>;
};

export type RegistryStore = {
  /** The current state. A new object whenever anything changes, so identity means "unchanged". */
  getSnapshot: () => RegistrySnapshot;
  /** Listens for changes (one per network-chunk batch, then one for done or error). */
  subscribe: (listener: () => void) => () => void;
  /** Abandons the current attempt and starts again from an empty list. */
  retry: () => void;
  /**
   * Whether `error` is what the current attempt's `complete` rejected with. A render can see that
   * rejection (through `use`) before the "error" snapshot reaches React, so boundaries need this.
   */
  isLoadFailure: (error: unknown) => boolean;
};

type Attempt = PromiseWithResolvers<readonly Package[]> & { failure?: { error: unknown } };

function newAttempt(): Attempt {
  const attempt = Promise.withResolvers<readonly Package[]>();
  // Rejections are surfaced through `status`; don't report them as unhandled.
  attempt.promise.catch(() => {});
  return attempt;
}

/**
 * Owns registry loading outside React, so that it starts once per page load: a component effect
 * would be run twice by StrictMode and abort the first request. Loading starts on the first
 * subscribe rather than at import, so importing it (tests, the static prerender) stays inert,
 * and it carries on when the last subscriber leaves.
 */
export function createRegistryStore({
  fetch,
}: { fetch?: typeof globalThis.fetch } = {}): RegistryStore {
  const listeners = new Set<() => void>();
  let attempt = newAttempt();
  let snapshot = emptySnapshot(attempt);
  let controller: AbortController | null = null;

  function emptySnapshot({ promise }: Attempt): RegistrySnapshot {
    return { packages: [], status: "loading", error: null, complete: promise };
  }

  function update(next: Partial<RegistrySnapshot>) {
    snapshot = { ...snapshot, ...next };
    for (const listener of listeners) listener();
  }

  function start(current: Attempt) {
    controller = new AbortController();
    const { signal } = controller;
    loadRegistry({
      signal,
      fetch,
      onBatch: (batch) => update({ packages: [...snapshot.packages, ...batch] }),
    }).then(
      (all) => {
        if (!all) return;
        update({ status: "done" });
        current.resolve(all);
      },
      (error: unknown) => {
        if (signal.aborted) return;
        current.failure = { error };
        update({ status: "error", error });
        current.reject(error);
      },
    );
  }

  return {
    getSnapshot: () => snapshot,
    isLoadFailure: (error) =>
      attempt.failure !== undefined && Object.is(attempt.failure.error, error),
    subscribe(listener) {
      listeners.add(listener);
      if (!controller) start(attempt);
      return () => listeners.delete(listener);
    },
    retry() {
      controller?.abort();
      attempt = newAttempt();
      snapshot = emptySnapshot(attempt);
      start(attempt);
      for (const listener of listeners) listener();
    },
  };
}

/** The app's single registry. */
export const registryStore: RegistryStore = createRegistryStore();
