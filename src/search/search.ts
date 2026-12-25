import uFuzzy from "@leeoniya/ufuzzy";
import type { Package } from "../registry/types.ts";

/** How many results the UI renders. A UI cap, not a performance knob. */
export const RESULT_LIMIT = 50;

// Single-error typo tolerance within each term.
const uf = new uFuzzy({ intraMode: 1, intraIns: 1 });

const lastSegment = (s: string) => s.slice(s.lastIndexOf("/") + 1).toLowerCase();

/** Packages whose name or alias ends in the query, or which install a command named like the query. */
export function exactMatches(pkgs: readonly Package[], query: string): Package[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return pkgs.filter(
    (p) =>
      lastSegment(p.name) === q ||
      p.aliases.some((a) => lastSegment(a) === q) ||
      p.commands.some((c) => c.toLowerCase() === q),
  );
}

function fuzzyRanked(haystack: string[], needle: string): number[] {
  const [idxs, info, order] = uf.search(haystack, needle, 0, Infinity);
  if (!idxs) return [];
  return info && order ? order.map((o) => info.idx[o]!) : idxs;
}

/** Exact tier, then fuzzy matches on names/commands/aliases/search words, then on descriptions. */
export function searchPackages(
  pkgs: readonly Package[],
  query: string,
  limit: number = RESULT_LIMIT,
): Package[] {
  // One User Timing mark per call (cheap, harmless in production): the E2E suite counts them to
  // prove the search runs only in the deferred render of a keystroke, never the urgent one.
  performance.mark("aqua:search");
  const needle = query.trim();
  if (!needle) return [];

  const out: Package[] = [];
  const seen = new Set<Package>();
  const push = (p: Package) => {
    if (out.length < limit && !seen.has(p)) {
      seen.add(p);
      out.push(p);
    }
  };

  exactMatches(pkgs, needle).forEach(push);
  const names = pkgs.map((p) => [p.name, ...p.commands, ...p.aliases, ...p.searchWords].join(" "));
  for (const i of fuzzyRanked(names, needle)) push(pkgs[i]!);
  const descriptions = pkgs.map((p) => p.description ?? "");
  for (const i of fuzzyRanked(descriptions, needle)) push(pkgs[i]!);
  return out;
}
