import type { Package } from "../registry/types.ts";

/** Sites whose first path segment is an account, so that account (not the host) is the owner. */
const HOSTING_SITES = new Set(["github.com", "gitlab.com", "codeberg.org", "gitea.com", "sr.ht"]);

/** Hosts that name a package index, not an author: its packages share no owner. */
const PACKAGE_INDEXES = new Set(["crates.io"]);

/**
 * Who publishes a package, read from its aqua name: the first segment (`hashicorp/terraform` →
 * `hashicorp`, `golang.org/x/tools/gopls` → `golang.org`), or host plus account on a hosting site
 * (`gitlab.com/gitlab-org/cli` → `gitlab.com/gitlab-org`). Null when the name doesn't say.
 */
export function ownerOf(name: string): string | null {
  const segments = name.split("/");
  const [first, second] = segments;
  if (!first || segments.length < 2 || PACKAGE_INDEXES.has(first)) return null;
  if (!HOSTING_SITES.has(first)) return first;
  return second && segments.length >= 3 ? `${first}/${second}` : null;
}

export type OwnerIndex = {
  /** The other packages under `name`'s owner, sorted by name. A fresh array on every call. */
  others: (packages: readonly Package[], name: string) => Package[];
};

/** Groups a package list by owner once, on first use, and keeps the grouping per list. */
export function createOwnerIndex(): OwnerIndex {
  const groups = new WeakMap<readonly Package[], Map<string, Package[]>>();
  function group(packages: readonly Package[]): Map<string, Package[]> {
    let byOwner = groups.get(packages);
    if (byOwner) return byOwner;
    byOwner = new Map();
    for (const pkg of packages) {
      const owner = ownerOf(pkg.name);
      if (owner === null) continue;
      const list = byOwner.get(owner);
      if (list) list.push(pkg);
      else byOwner.set(owner, [pkg]);
    }
    for (const list of byOwner.values()) list.sort((a, b) => a.name.localeCompare(b.name, "en"));
    groups.set(packages, byOwner);
    return byOwner;
  }
  return {
    others(packages, name) {
      const owner = ownerOf(name);
      if (owner === null) return [];
      return (group(packages).get(owner) ?? []).filter((pkg) => pkg.name !== name);
    },
  };
}

export const ownerIndex = createOwnerIndex();
