import { expect, test } from "vitest";
import { parseEntry } from "./parse.ts";
import { splitEntries } from "./split.ts";
import { streamPackages } from "./stream.ts";
import { byteStream, chunksOf, collect, sampleText } from "./testUtils.ts";

test("streamPackages over 1-byte chunks yields the same packages as split+parse", async () => {
  const expected = (await collect(splitEntries(chunksOf(sampleText, 4096)))).map(parseEntry);
  const actual = await collect(streamPackages(byteStream(sampleText)));
  expect(actual.map((p) => p.name)).toEqual(expected.map((p) => p.name));
  expect(actual).toHaveLength(7);
});

test("multi-byte UTF-8 split across chunks decodes intact", async () => {
  const extra =
    "\n  - type: github_release\n    repo_owner: example\n    repo_name: nihongo\n    description: 日本語の説明 — ✓";
  const pkgs = await collect(streamPackages(byteStream(sampleText + extra)));
  expect(pkgs.at(-1)?.description).toBe("日本語の説明 — ✓");
});

test("streamPackageBatches groups the entries completed within each input chunk", async () => {
  const { streamPackageBatches } = await import("./stream.ts");
  const oneChunk = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(c) {
      c.enqueue(new TextEncoder().encode(sampleText));
      c.close();
    },
  });
  const batches = await collect(streamPackageBatches(oneChunk));
  // Six entries complete inside the single chunk; the last one is flushed at end of stream.
  expect(batches.map((b) => b.length)).toEqual([6, 1]);
});

test("streamPackageBatches flattened equals streamPackages", async () => {
  const { streamPackageBatches } = await import("./stream.ts");
  const batches = await collect(streamPackageBatches(byteStream(sampleText)));
  const flat = batches.flat().map((p) => p.name);
  const single = (await collect(streamPackages(byteStream(sampleText)))).map((p) => p.name);
  expect(flat).toEqual(single);
  expect(batches.every((b) => b.length > 0)).toBe(true);
});

test("streamPackageBatches awaits the given yield between entries within a chunk", async () => {
  const { streamPackageBatches } = await import("./stream.ts");
  const oneChunk = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(c) {
      c.enqueue(new TextEncoder().encode(sampleText));
      c.close();
    },
  });
  let yields = 0;
  const batches = await collect(
    streamPackageBatches(oneChunk, { yieldBetweenEntries: async () => void yields++ }),
  );
  expect(batches.map((b) => b.length)).toEqual([6, 1]);
  // One yield before each entry after the first in a batch: (6 - 1) + (1 - 1).
  expect(yields).toBe(5);
});
