import { expect, test, vi } from "vitest";
import { packageFileUrl } from "./config.ts";
import { createPackageFileCache, loadPackageFile } from "./packageFile.ts";
import { splitEntries } from "./split.ts";
import { streamPackages } from "./stream.ts";
import { byteStream, chunksOf, collect, sampleText } from "./testUtils.ts";

const fromFullRegistry = await collect(streamPackages(byteStream(sampleText)));
const entryTexts = await collect(splitEntries(chunksOf(sampleText, 1024)));
const entryOf = (name: string) => entryTexts[fromFullRegistry.findIndex((p) => p.name === name)]!;

/** A pkgs/<name>/registry.yaml as aqua-registry lays it out: a schema comment, then `packages:`. */
function packageFile(...names: string[]): string {
  return [
    "# yaml-language-server: $schema=https://raw.githubusercontent.com/aquaproj/aqua/main/json-schema/registry.json",
    "packages:",
    ...names.map(entryOf),
    "",
  ].join("\n");
}

const respond = (body: string, status = 200) =>
  vi.fn(async (_input: RequestInfo | URL) => new Response(byteStream(body), { status }));

test("parses the package from its own file exactly as the full registry does", async () => {
  for (const name of ["NetApp/trident/tridentctl", "goss-org/goss/dcgoss", "golang/go"]) {
    const fetch = respond(packageFile(name));
    const pkg = await loadPackageFile(name, { fetch });
    expect(pkg).toEqual(fromFullRegistry.find((p) => p.name === name));
    expect(fetch).toHaveBeenCalledWith(packageFileUrl(name));
  }
});

test("resolves a go_install entry named by its path", async () => {
  const name = "kubernetes-sigs/controller-tools/controller-gen";
  const pkg = await loadPackageFile(name, { fetch: respond(packageFile(name)) });
  expect(pkg).toMatchObject({ name, type: "go_install" });
});

test("picks the entry whose resolved name matches when the file holds several", async () => {
  const fetch = respond(packageFile("golang/go", "NetApp/trident/tridentctl", "1password/cli"));
  const pkg = await loadPackageFile("NetApp/trident/tridentctl", { fetch });
  expect(pkg?.name).toBe("NetApp/trident/tridentctl");
});

test("gives null when no entry's name matches, even if an alias does", async () => {
  // The alias is resolved by the full registry, which also knows whether a package with that
  // exact name exists elsewhere.
  const fetch = respond(packageFile("goss-org/goss/dcgoss"));
  expect(await loadPackageFile("aelsabbahy/goss/dcgoss", { fetch })).toBeNull();
  expect(await loadPackageFile("someone/else", { fetch })).toBeNull();
});

test("gives null on a 404", async () => {
  expect(await loadPackageFile("x/y", { fetch: respond("404: Not Found", 404) })).toBeNull();
});

test("gives null on a network error", async () => {
  const fetch = vi.fn(async () => {
    throw new TypeError("Failed to fetch");
  });
  expect(await loadPackageFile("x/y", { fetch })).toBeNull();
});

test("gives null when the body breaks off before the entry", async () => {
  const fetch = vi.fn(
    async () =>
      new Response(
        new ReadableStream({
          pull(controller) {
            controller.error(new TypeError("network error"));
          },
        }),
      ),
  );
  expect(await loadPackageFile("x/y", { fetch })).toBeNull();
});

test("gives null when the file does not parse", async () => {
  const fetch = respond("packages:\n  - name: [unclosed\n");
  expect(await loadPackageFile("x/y", { fetch })).toBeNull();
});

test("the cache is inert until asked", () => {
  const fetch = respond(packageFile("golang/go"));
  createPackageFileCache({ fetch });
  expect(fetch).not.toHaveBeenCalled();
});

test("the cache fetches each name once and hands back the same promise", async () => {
  const fetch = vi.fn(async (input: RequestInfo | URL) =>
    String(input) === packageFileUrl("golang/go")
      ? new Response(byteStream(packageFile("golang/go")))
      : new Response("404: Not Found", { status: 404 }),
  );
  const cache = createPackageFileCache({ fetch });
  const first = cache.get("golang/go");
  expect(cache.get("golang/go")).toBe(first);
  expect((await first)?.name).toBe("golang/go");
  expect(cache.get("golang/go")).toBe(first);
  // A miss is remembered too: the full registry decides from then on.
  const miss = cache.get("x/y");
  expect(await miss).toBeNull();
  expect(cache.get("x/y")).toBe(miss);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("never fetches outside aqua-registry's pkgs/ for a name with '.', '..' or empty segments", async () => {
  const fetch = respond(packageFile("golang/go"));
  for (const name of [
    "../../../../evil/repo/main/x",
    "a/../../b",
    "./a/b",
    "a//b",
    "/a/b",
    "a/b/",
    "a#../../b",
    "a#.#b",
    "a/b#",
  ]) {
    expect(await loadPackageFile(name, { fetch })).toBeNull();
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("maps a '#' name to its pkgs/ path", async () => {
  const fetch = respond("404: Not Found", 404);
  await loadPackageFile("_go/sigsum.org/sigsum-go#cmd/sigsum-key", { fetch });
  expect(fetch).toHaveBeenCalledWith(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/_go/sigsum.org/sigsum-go/cmd/sigsum-key/registry.yaml",
  );
});
