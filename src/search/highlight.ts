import { lastSegment, uf } from "./fuzzy.ts";

export type Range = [start: number, end: number];

/**
 * Where `query` matches `text`, as sorted, non-overlapping, non-empty [start, end) ranges; [] when
 * it does not match. Matches as searchPackages does (the same uFuzzy instance, the whole query at
 * once), so a highlight never claims a match the search would not make.
 */
export function highlightRanges(text: string, query: string): Range[] {
  const needle = query.trim();
  if (!needle || !text) return [];

  // The exact tier: a name whose last segment is the query ranks first for that segment, which
  // uFuzzy may not pick (it highlights the owner in "cli/cli" for "cli").
  if (lastSegment(text) === needle.toLowerCase()) {
    return [[text.lastIndexOf("/") + 1, text.length]];
  }

  const haystack = [text];
  const idxs = uf.filter(haystack, needle);
  if (!idxs?.length) return [];
  const flat = uf.info(idxs, haystack, needle).ranges[0] ?? [];
  return normalize(flat, text.length);
}

/** uFuzzy's flat [start, end, start, end, …], clamped, sorted and with touching runs merged. */
function normalize(flat: readonly number[], length: number): Range[] {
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
