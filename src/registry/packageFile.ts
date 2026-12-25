import { packageFileUrl } from "./config.ts";
import { streamPackages } from "./stream.ts";
import type { Package } from "./types.ts";

/**
 * Loads one package from its own `pkgs/<name>/registry.yaml`, parsed by the same code as the full
 * registry. Resolves with the entry whose resolved name is exactly `name`, or null on anything
 * else (404, network error, no such entry, unparsable): a miss never means "not in
 * aqua-registry", since aliases and some names have no file of their own. It never rejects.
 */
export async function loadPackageFile(
  name: string,
  { fetch = globalThis.fetch }: { fetch?: typeof globalThis.fetch } = {},
): Promise<Package | null> {
  try {
    const res = await fetch(packageFileUrl(name));
    if (!res.ok || !res.body) return null;
    for await (const pkg of streamPackages(res.body)) if (pkg.name === name) return pkg;
    return null;
  } catch {
    return null;
  }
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
