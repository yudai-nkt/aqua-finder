import { describe, expect, test } from "vitest";
import { highlightNameRanges, highlightRanges, normalizeRanges } from "./highlight.ts";

/** The highlighted substrings, in order. */
const marked = (text: string, query: string) =>
  highlightRanges(text, query).map(([start, end]) => text.slice(start, end));

describe("highlightRanges", () => {
  test("an exact substring", () => {
    expect(highlightRanges("BurntSushi/ripgrep", "ripgrep")).toEqual([[11, 18]]);
  });

  test("ignores case", () => {
    expect(marked("BurntSushi/ripgrep", "RipGrep")).toEqual(["ripgrep"]);
    expect(marked("Terraform enables you to ...", "terraform")).toEqual(["Terraform"]);
  });

  test("tolerates a typo, as the search does", () => {
    const ranges = highlightRanges("BurntSushi/ripgrep", "ripgrp");
    expect(ranges.length).toBeGreaterThan(0);
    expect(marked("BurntSushi/ripgrep", "ripgrp").join("")).toMatch(/^rip/);
  });

  test("highlights each term of a multi-term query", () => {
    expect(
      marked("ripgrep recursively searches directories for a regex pattern", "ripgrep regex"),
    ).toEqual(["ripgrep", "regex"]);
  });

  test("returns nothing when the text does not match", () => {
    expect(highlightRanges("cli/cli", "gh")).toEqual([]);
    expect(highlightRanges("GitHub’s official command line tool", "qqzzxxjjvv")).toEqual([]);
  });

  test("returns nothing for an empty or blank query", () => {
    expect(highlightRanges("BurntSushi/ripgrep", "")).toEqual([]);
    expect(highlightRanges("BurntSushi/ripgrep", "   ")).toEqual([]);
  });

  test("returns nothing for empty text", () => {
    expect(highlightRanges("", "ripgrep")).toEqual([]);
  });

  test("ranges are in bounds, non-empty, sorted and non-overlapping", () => {
    for (const [text, query] of [
      ["BurntSushi/ripgrep", "ripgrp"],
      ["ripgrep recursively searches directories for a regex pattern", "ripgrep regex"],
      ["rga: ripgrep, but also search in PDFs, E-Books, Office documents", "rg  pdf"],
      ["hashicorp/terraform", "terraform"],
    ] as const) {
      const ranges = highlightRanges(text, query);
      expect(ranges.length).toBeGreaterThan(0);
      let previousEnd = 0;
      for (const [start, end] of ranges) {
        expect(start).toBeGreaterThanOrEqual(previousEnd);
        expect(end).toBeGreaterThan(start);
        expect(end).toBeLessThanOrEqual(text.length);
        previousEnd = end;
      }
    }
  });

  test("terms that match side by side read as one run", () => {
    expect(highlightRanges("hashicorp/terraform", "terra form")).toEqual([[10, 19]]);
  });

  test("a negated term is excluded, as the search excludes it", () => {
    // The positive term still marks; uFuzzy's filter/info alone would treat "-foo" as a term.
    expect(marked("BurntSushi/ripgrep", "ripgrep -foo")).toEqual(["ripgrep"]);
    // The search drops a text containing the negated term, so nothing in it is marked.
    expect(
      highlightRanges(
        "ripgrep recursively searches directories for a regex pattern",
        "ripgrep -regex",
      ),
    ).toEqual([]);
    expect(highlightRanges("ripgrep", "rip -grep")).toEqual([]);
    expect(highlightRanges("ripgrep", "-foo")).toEqual([]);
  });

  test("plain text gets no exact-tier treatment of its last slash segment", () => {
    // Only names have the exact tier: prose marks where uFuzzy matches, the first "bar".
    expect(highlightRanges("bar tool, see x/bar", "bar")).toEqual([[0, 3]]);
  });
});

describe("highlightNameRanges", () => {
  test("matches like highlightRanges", () => {
    expect(highlightNameRanges("BurntSushi/ripgrep", "ripgrp")).toEqual(
      highlightRanges("BurntSushi/ripgrep", "ripgrp"),
    );
    expect(highlightNameRanges("BurntSushi/ripgrep", "ripgrep -foo")).toEqual([[11, 18]]);
    expect(highlightNameRanges("cli/cli", "gh")).toEqual([]);
    expect(highlightNameRanges("cli/cli", " ")).toEqual([]);
  });

  test("highlights the last segment when it equals the query (the exact tier)", () => {
    // uFuzzy alone would highlight the owner "cli" at [0, 3]; the exact tier matched the last one.
    expect(highlightNameRanges("cli/cli", "cli")).toEqual([[4, 7]]);
    expect(highlightNameRanges("cli/cli", " CLI ")).toEqual([[4, 7]]);
    expect(highlightNameRanges("kubernetes/kubernetes/kubectl", "kubectl")).toEqual([[22, 29]]);
  });
});

describe("normalizeRanges", () => {
  test("pairs up, clamps, sorts and merges overlapping or touching ranges", () => {
    expect(normalizeRanges([12, 15, 0, 3, 2, 5, 5, 7, 9, 9, 18, 30], 20)).toEqual([
      [0, 7],
      [12, 15],
      [18, 20],
    ]);
  });

  test("drops a trailing unpaired offset", () => {
    expect(normalizeRanges([1, 2, 4], 10)).toEqual([[1, 2]]);
  });
});
