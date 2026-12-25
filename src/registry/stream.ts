import { parseEntry } from "./parse.ts";
import { splitEntryBatches } from "./split.ts";
import type { Package } from "./types.ts";

/**
 * Streams packages out of a registry.yaml response body, grouped by the network chunk in which
 * each entry became complete. The chunking is decided by the browser, not by this app.
 */
export async function* streamPackageBatches(
  body: ReadableStream<BufferSource>,
  options: {
    /** Awaited between entries of one chunk, so a large (e.g. cached) chunk doesn't parse in one task. */
    yieldBetweenEntries?: () => Promise<void>;
  } = {},
): AsyncGenerator<Package[]> {
  const text = body.pipeThrough(new TextDecoderStream());
  for await (const entries of splitEntryBatches(text)) {
    const batch: Package[] = [];
    for (const [i, entry] of entries.entries()) {
      if (i > 0 && options.yieldBetweenEntries) await options.yieldBetweenEntries();
      try {
        batch.push(parseEntry(entry));
      } catch (error) {
        console.warn("Skipping unparsable registry entry", error, entry.slice(0, 200));
      }
    }
    if (batch.length > 0) yield batch;
  }
}

/** Like `streamPackageBatches`, one package at a time. */
export async function* streamPackages(body: ReadableStream<BufferSource>): AsyncGenerator<Package> {
  for await (const batch of streamPackageBatches(body)) yield* batch;
}
