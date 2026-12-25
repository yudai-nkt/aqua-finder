import { packageDirSegments, packageFileUrl, REGISTRY_REF } from "./config.ts";
import { streamPackages } from "./stream.ts";
import type { Package } from "./types.ts";

/**
 * Loads one package from its own `pkgs/<name>/registry.yaml`, parsed by the same code as the full
 * registry. Resolves with the entry whose resolved name is exactly `name`, or null on anything
 * else (404, network error, no such entry, unparsable): a miss never means "not in
 * aqua-registry", since aliases and some names have no file of their own. It never rejects.
 *
 * The name comes from the URL, so a name that could leave aqua-registry's pkgs/ (a `.`, `..` or
 * empty segment, also after `#` maps to `/`) is a miss without any request: `..%2F..` would
 * otherwise fetch, and render, another repository's file.
 */
export async function loadPackageFile(
  name: string,
  { fetch = globalThis.fetch }: { fetch?: typeof globalThis.fetch } = {},
): Promise<Package | null> {
  try {
    const url = urlInPkgs(name, packageFileUrl(name));
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok || !res.body) return null;
    for await (const pkg of streamPackages(res.body)) if (pkg.name === name) return pkg;
    return null;
  } catch {
    return null;
  }
}

/**
 * `url` (one of the package's files under pkgs/) if it stays under aqua-registry's pkgs/ for this
 * ref, else null. Also refuses a name with a `.`, `..` or empty segment, before any request.
 */
export function urlInPkgs(name: string, url: string): string | null {
  if (packageDirSegments(name).some((s) => s === "" || s === "." || s === "..")) return null;
  const pkgs = `/aquaproj/aqua-registry/${encodeURIComponent(REGISTRY_REF)}/pkgs/`;
  return new URL(url).pathname.startsWith(pkgs) ? url : null;
}

export type PackageFileCache = {
  /** The same promise for every call with one name, so a render can `use` it. */
  get: (name: string) => Promise<Package | null>;
};

/**
 * One request per name per page load. Unbounded on purpose: it is only asked for names the
 * streamed registry did not have yet when a detail page rendered, so it holds a handful of small
 * packages at most.
 */
export function createPackageFileCache({
  fetch,
}: { fetch?: typeof globalThis.fetch } = {}): PackageFileCache {
  const cache = new Map<string, Promise<Package | null>>();
  return {
    get(name) {
      let promise = cache.get(name);
      if (!promise) {
        promise = loadPackageFile(name, { fetch });
        cache.set(name, promise);
      }
      return promise;
    },
  };
}

/** The app's cache of single-package files. */
export const packageFiles: PackageFileCache = createPackageFileCache();
