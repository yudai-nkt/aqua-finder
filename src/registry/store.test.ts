import { expect, test, vi } from "vitest";
import { HttpError } from "./errorMessage.ts";
import { createRegistryStore, type RegistrySnapshot } from "./store.ts";
import { byteStream, collect, sampleText } from "./testUtils.ts";
import { streamPackages } from "./stream.ts";

const expectedNames = (await collect(streamPackages(byteStream(sampleText)))).map((p) => p.name);

/** Responds with the sample registry, one byte per network chunk (so several batches). */
const chunkedFetch = () => vi.fn(async () => new Response(byteStream(sampleText), { status: 200 }));

/** A body that delivers the first half of the sample, then fails like a dropped connection. */
function interruptedBody(): ReadableStream<Uint8Array<ArrayBuffer>> {
  const bytes = new TextEncoder().encode(sampleText);
  const half = Math.floor(bytes.length / 2);
  let i = 0;
  return new ReadableStream({
    pull(controller) {
      if (i < half) controller.enqueue(bytes.slice(i, ++i));
      else controller.error(new TypeError("network error"));
    },
  });
}

/** Records every snapshot the store notifies with. */
function record(store: ReturnType<typeof createRegistryStore>) {
  const seen: RegistrySnapshot[] = [];
  const unsubscribe = store.subscribe(() => seen.push(store.getSnapshot()));
  return { seen, unsubscribe };
}

test("is inert until the first subscriber", () => {
  const fetch = chunkedFetch();
  const store = createRegistryStore({ fetch });
  expect(store.getSnapshot()).toMatchObject({ packages: [], status: "loading", error: null });
  expect(fetch).not.toHaveBeenCalled();
});

test("loads once across several subscribers and resubscription", async () => {
  const fetch = chunkedFetch();
  const store = createRegistryStore({ fetch });
  // StrictMode-style subscribe, unsubscribe, subscribe again, plus a second consumer.
  store.subscribe(() => {})();
  const { unsubscribe } = record(store);
  record(store);
  unsubscribe();
  await store.getSnapshot().complete;
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(store.getSnapshot().packages.map((p) => p.name)).toEqual(expectedNames);
});

test("notifies once per batch, in order, each snapshot extending the previous one", async () => {
  const store = createRegistryStore({ fetch: chunkedFetch() });
  const { seen } = record(store);
  await store.getSnapshot().complete;
  const loading = seen.filter((s) => s.status === "loading");
  expect(loading.length).toBeGreaterThan(1);
  for (const [i, s] of loading.entries()) {
    const prev = i === 0 ? [] : loading[i - 1]!.packages;
    expect(s.packages.length).toBeGreaterThan(prev.length);
    expect(s.packages.slice(0, prev.length)).toEqual(prev);
  }
  expect(loading.at(-1)!.packages.map((p) => p.name)).toEqual(expectedNames);
});

test("on success, sets status done and resolves complete with every package", async () => {
  const store = createRegistryStore({ fetch: chunkedFetch() });
  const { seen } = record(store);
  const all = await store.getSnapshot().complete;
  expect(all.map((p) => p.name)).toEqual(expectedNames);
  expect(seen.at(-1)).toMatchObject({ status: "done", error: null });
  expect(store.getSnapshot().packages).toEqual(all);
});

test("on error, sets status error and rejects complete", async () => {
  const store = createRegistryStore({ fetch: async () => new Response("nope", { status: 503 }) });
  const { seen } = record(store);
  await expect(store.getSnapshot().complete).rejects.toEqual(new HttpError(503));
  expect(seen.at(-1)).toMatchObject({ status: "error", error: new HttpError(503) });
});

test("keeps packages loaded before an interruption, and the error", async () => {
  const store = createRegistryStore({
    fetch: async () => new Response(interruptedBody(), { status: 200 }),
  });
  record(store);
  await expect(store.getSnapshot().complete).rejects.toThrow("network error");
  const snapshot = store.getSnapshot();
  expect(snapshot.status).toBe("error");
  expect(snapshot.packages.length).toBeGreaterThan(0);
  expect(snapshot.packages.length).toBeLessThan(expectedNames.length);
});

test("retry after an error restarts from an empty list with a fresh complete", async () => {
  let calls = 0;
  const fetch = vi.fn(async () =>
    ++calls === 1
      ? new Response(interruptedBody(), { status: 200 })
      : new Response(byteStream(sampleText), { status: 200 }),
  );
  const store = createRegistryStore({ fetch });
  record(store);
  const failed = store.getSnapshot().complete;
  await expect(failed).rejects.toThrow();

  store.retry();
  const retried = store.getSnapshot();
  expect(retried).toMatchObject({ packages: [], status: "loading", error: null });
  expect(retried.complete).not.toBe(failed);

  const all = await retried.complete;
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(all.map((p) => p.name)).toEqual(expectedNames);
  expect(store.getSnapshot()).toMatchObject({ status: "done", packages: all });
});

test("retry while loading drops the abandoned attempt's batches", async () => {
  const fetch = chunkedFetch();
  const store = createRegistryStore({ fetch });
  let retried = false;
  store.subscribe(() => {
    if (!retried && store.getSnapshot().packages.length > 0) {
      retried = true;
      store.retry();
    }
  });
  // The first notification triggers the retry, so wait on the attempt it started.
  await vi.waitUntil(() => retried);
  await store.getSnapshot().complete;
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(store.getSnapshot().packages.map((p) => p.name)).toEqual(expectedNames);
});

test("recognises the current attempt's load failure, and nothing else", async () => {
  let calls = 0;
  const store = createRegistryStore({
    fetch: async () =>
      ++calls === 1
        ? new Response("nope", { status: 503 })
        : new Response(byteStream(sampleText), { status: 200 }),
  });
  record(store);
  expect(store.isLoadFailure(new HttpError(503))).toBe(false);
  const reason: unknown = await store.getSnapshot().complete.catch((e: unknown) => e);
  expect(store.isLoadFailure(reason)).toBe(true);
  expect(store.isLoadFailure(new HttpError(503))).toBe(false);
  expect(store.isLoadFailure(new Error("render bug"))).toBe(false);

  store.retry();
  expect(store.isLoadFailure(reason)).toBe(false);
  await store.getSnapshot().complete;
  expect(store.isLoadFailure(reason)).toBe(false);
});
