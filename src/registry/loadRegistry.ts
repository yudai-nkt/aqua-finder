import { registryUrl } from "./config.ts";
import { HttpError } from "./errorMessage.ts";
import { streamPackageBatches } from "./stream.ts";
import type { Package } from "./types.ts";
import { yieldToMain } from "./yieldToMain.ts";

/**
 * Streams the registry, handing each network chunk's packages to `onBatch` and yielding to the
 * event loop in between. Resolves with every package, or `undefined` if `signal` aborted;
 * rejects on network or HTTP errors.
 *
 * Kept outside the component: React Compiler (Rust port) can't yet compile `for await` or a
 * `throw` inside `try`, and would otherwise skip the whole provider.
 */
export async function loadRegistry({
  signal,
  onBatch,
  fetch = globalThis.fetch,
}: {
  signal: AbortSignal;
  onBatch: (batch: Package[]) => void;
  fetch?: typeof globalThis.fetch;
}): Promise<Package[] | undefined> {
  const res = await fetch(registryUrl(), { signal });
  if (!res.ok || !res.body) throw new HttpError(res.status);
  const loaded: Package[] = [];
  // One batch per network chunk: the browser decides the batch size, not this app.
  for await (const batch of streamPackageBatches(res.body, { yieldBetweenEntries: yieldToMain })) {
    if (signal.aborted) return undefined;
    loaded.push(...batch);
    onBatch(batch);
    await yieldToMain();
  }
  return signal.aborted ? undefined : loaded;
}
