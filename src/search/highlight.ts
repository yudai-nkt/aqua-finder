import { lastSegment, uf } from "./fuzzy.ts";

export type Range = [start: number, end: number];

/**
 * Where `query` matches `text` (a description or other shown text), as sorted, non-overlapping,
 * non-empty [start, end) ranges; [] when it does not match. Runs uFuzzy's search exactly as
 * searchPackages does (same instance, same query semantics, `-term` exclusions included), but on
 * this text alone, so it marks only what the query matches in what the row shows.
 */
export function highlightRanges(text: string, query: string): Range[] {
  const needle = query.trim();
  if (!needle || !text) return [];
  // search(), not filter() + info(): only search() applies `-term` exclusions.
  const [idxs, info, order] = uf.search([text], needle, 0, Infinity);
  if (!idxs?.length || !info || !order?.length) return [];
  return normalizeRanges(info.ranges[order[0]!] ?? [], text.length);
}

/**
 * highlightRanges for a package name, plus the exact tier: a name whose last segment equals the
 * query ranks first for that segment, which uFuzzy may not pick (it marks the owner in "cli/cli"
 * for "cli"), so that segment is what gets marked.
 */
export function highlightNameRanges(name: string, query: string): Range[] {
  const needle = query.trim();
  if (needle && lastSegment(name) === needle.toLowerCase()) {
    return [[name.lastIndexOf("/") + 1, name.length]];
  }
  return highlightRanges(name, query);
}

/**
 * Flat [start, end, start, end, …] offsets (uFuzzy's form) as clamped, sorted ranges with
 * overlapping or touching runs merged. uFuzzy already returns them so today; this keeps the
 * contract if it ever does not.
 */
export function normalizeRanges(flat: readonly number[], length: number): Range[] {
  const ranges: Range[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const start = Math.max(0, flat[i]!);
    const end = Math.min(length, flat[i + 1]!);
    if (end > start) ranges.push([start, end]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const out: Range[] = [];
  for (const [start, end] of ranges) {
    const last = out.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}
