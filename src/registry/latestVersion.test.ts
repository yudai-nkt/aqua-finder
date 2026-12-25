import { expect, test, vi } from "vitest";
import { pkgYamlUrl } from "./config.ts";
import {
  createLatestVersionCache,
  loadLatestVersion,
  parseLatestVersion,
} from "./latestVersion.ts";

// Verbatim heads of upstream pkgs/<name>/pkg.yaml files (aqua-registry, 2026-12-25).
const RIPGREP = `packages:
  - name: BurntSushi/ripgrep@16.0.0
  - name: BurntSushi/ripgrep
    version: 15.2.0
  - name: BurntSushi/ripgrep
    version: 13.0.0
`;
const MAS = `packages:
  - name: mas-cli/mas@v7.0.0
  - name: mas-cli/mas@v4.1.0
  - name: mas-cli/mas
    version: v1.8.6
`;
const SIGSUM = `packages:
  - name: _go/sigsum.org/sigsum-go#cmd/sigsum-key@v0.11.2
`;
// Pinned to a commit and never bumped by aqua-registry's bot: not a release.
const PPROF = `packages:
  - name: google/pprof
    version: "d04f2422c8a17569c14e84da0fae252d9529826b"
`;

test("the first entry's name@version gives the latest version", () => {
  expect(parseLatestVersion(RIPGREP, "BurntSushi/ripgrep")).toBe("16.0.0");
  expect(parseLatestVersion(MAS, "mas-cli/mas")).toBe("v7.0.0");
  expect(parseLatestVersion(SIGSUM, "_go/sigsum.org/sigsum-go#cmd/sigsum-key")).toBe("v0.11.2");
});

test("a first entry with a separate version field gives null", () => {
  expect(parseLatestVersion(PPROF, "google/pprof")).toBeNull();
});

test("a first entry for another name gives null", () => {
  expect(parseLatestVersion(RIPGREP, "BurntSushi/rip")).toBeNull();
  expect(parseLatestVersion(RIPGREP, "BurntSushi/ripgrep-all")).toBeNull();
});

test("anything malformed gives null", () => {
  for (const text of [
    "",
    "packages: []",
    "packages:\n  - name: BurntSushi/ripgrep@\n",
    "packages:\n  - name: 1\n",
    "packages: {",
    "- BurntSushi/ripgrep@16.0.0",
  ]) {
    expect(parseLatestVersion(text, "BurntSushi/ripgrep")).toBeNull();
  }
});

const respond = (body: string, status = 200) =>
  vi.fn(async (_input: RequestInfo | URL) => new Response(body, { status }));

test("loads the version from the package's pkg.yaml", async () => {
  const fetch = respond(RIPGREP);
  expect(await loadLatestVersion("BurntSushi/ripgrep", { fetch })).toBe("16.0.0");
  expect(fetch).toHaveBeenCalledWith(pkgYamlUrl("BurntSushi/ripgrep"));
});

test("gives null on a 404 or a network error, never rejects", async () => {
  expect(await loadLatestVersion("x/y", { fetch: respond("404: Not Found", 404) })).toBeNull();
  const fetch = vi.fn(async () => {
    throw new TypeError("Failed to fetch");
  });
  expect(await loadLatestVersion("x/y", { fetch })).toBeNull();
});

test("a name that would leave pkgs/ gives null without a request", async () => {
  const fetch = respond(RIPGREP);
  for (const name of ["../../evil/repo", "a/./b", "a//b", "a#../../b", ""]) {
    expect(await loadLatestVersion(name, { fetch })).toBeNull();
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("the cache asks once per name and hands back the same promise", async () => {
  const fetch = respond(RIPGREP);
  const cache = createLatestVersionCache({ fetch });
  const first = cache.get("BurntSushi/ripgrep");
  expect(cache.get("BurntSushi/ripgrep")).toBe(first);
  expect(await first).toBe("16.0.0");
  expect(fetch).toHaveBeenCalledTimes(1);
});
