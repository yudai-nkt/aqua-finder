import { expect, test } from "vitest";
import { HttpError } from "./errorMessage.ts";
import { loadRegistry } from "./loadRegistry.ts";
import type { Package } from "./types.ts";
import { sampleText } from "./testUtils.ts";

const okFetch: typeof fetch = async () => new Response(sampleText, { status: 200 });

test("streams batches to onBatch and resolves with every package", async () => {
  const seen: Package[] = [];
  const all = await loadRegistry({
    signal: new AbortController().signal,
    onBatch: (batch) => seen.push(...batch),
    fetch: okFetch,
  });
  expect(all).toHaveLength(7);
  expect(seen.map((p) => p.name)).toEqual(all?.map((p) => p.name));
});

test("resolves undefined and stops when aborted", async () => {
  const controller = new AbortController();
  let batches = 0;
  const all = await loadRegistry({
    signal: controller.signal,
    onBatch: () => {
      batches++;
      controller.abort();
    },
    fetch: okFetch,
  });
  expect(all).toBeUndefined();
  expect(batches).toBe(1);
});

test("rejects with HttpError on a non-OK response", async () => {
  await expect(
    loadRegistry({
      signal: new AbortController().signal,
      onBatch: () => {},
      fetch: async () => new Response("nope", { status: 404 }),
    }),
  ).rejects.toEqual(new HttpError(404));
});
