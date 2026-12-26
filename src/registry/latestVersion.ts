import { load } from "js-yaml";
import { pkgYamlUrl } from "./config.ts";
import { urlInPkgs } from "./packageFile.ts";

/**
 * The latest version aqua-registry knows for the package, from its pkg.yaml: the first entry,
 * when it is written `<name>@<version>`. aqua-registry's bot rewrites that entry on each release,
 * so it can trail the upstream release briefly. A first entry with a separate `version:` field is
 * a pinned version (often a commit hash) the bot does not bump, so it gives null, as does
 * anything else unexpected.
 */
export function parseLatestVersion(text: string, name: string): string | null {
  try {
    const doc = load(text) as { packages?: unknown } | null;
    const first: unknown = Array.isArray(doc?.packages) ? doc.packages[0] : undefined;
    const entry = first as { name?: unknown } | undefined;
    if (typeof entry?.name !== "string" || !entry.name.startsWith(`${name}@`)) return null;
    return entry.name.slice(name.length + 1) || null;
  } catch {
    return null;
  }
}

/** Loads the latest version from the package's pkg.yaml, or null on any miss. Never rejects. */
export async function loadLatestVersion(
  name: string,
  { fetch = globalThis.fetch }: { fetch?: typeof globalThis.fetch } = {},
): Promise<string | null> {
  try {
    const url = urlInPkgs(name, pkgYamlUrl(name));
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    return parseLatestVersion(await res.text(), name);
  } catch {
    return null;
  }
}

export type LatestVersionCache = {
  /** The same promise for every call with one name, so a render can `use` it. */
  get: (name: string) => Promise<string | null>;
};

/** One request per name per page load; it holds one short string per detail page visited. */
export function createLatestVersionCache({
  fetch,
}: { fetch?: typeof globalThis.fetch } = {}): LatestVersionCache {
  const cache = new Map<string, Promise<string | null>>();
  return {
    get(name) {
      let promise = cache.get(name);
      if (!promise) {
        promise = loadLatestVersion(name, { fetch });
        cache.set(name, promise);
      }
      return promise;
    },
  };
}

/** The app's cache of latest versions. */
export const latestVersions: LatestVersionCache = createLatestVersionCache();
