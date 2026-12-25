import uFuzzy from "@leeoniya/ufuzzy";

/**
 * The one fuzzy matcher, shared by searching and highlighting so both apply the same options and
 * query semantics. Single-error typo tolerance within each term.
 */
export const uf = new uFuzzy({ intraMode: 1, intraIns: 1 });

/** The part after the last "/", lowercased: what the exact tier compares to the query. */
export const lastSegment = (s: string) => s.slice(s.lastIndexOf("/") + 1).toLowerCase();
