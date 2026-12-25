import type { Package } from "../registry/types.ts";

export type Resolved = { kind: "found"; pkg: Package } | { kind: "pending" } | { kind: "notFound" };

/** Looks a package up by exact name or alias. "notFound" is only possible once loading is done. */
export function resolvePackage(pkgs: readonly Package[], done: boolean, name: string): Resolved {
  const pkg = pkgs.find((p) => p.name === name) ?? pkgs.find((p) => p.aliases.includes(name));
  if (pkg) return { kind: "found", pkg };
  return done ? { kind: "notFound" } : { kind: "pending" };
}
