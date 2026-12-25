import { parseEntry } from "./parse.ts";
import { splitEntries } from "./split.ts";
import type { Package } from "./types.ts";

/** Streams packages out of a registry.yaml response body, one entry at a time. */
export async function* streamPackages(body: ReadableStream<BufferSource>): AsyncGenerator<Package> {
  const text = body.pipeThrough(new TextDecoderStream());
  for await (const entry of splitEntries(text)) {
    let pkg: Package;
    try {
      pkg = parseEntry(entry);
    } catch (error) {
      console.warn("Skipping unparsable registry entry", error, entry.slice(0, 200));
      continue;
    }
    yield pkg;
  }
}
