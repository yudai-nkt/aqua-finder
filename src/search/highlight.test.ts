import { describe, expect, test } from "vitest";
import { highlightRanges } from "./highlight.ts";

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

  test("highlights the name's last segment when it equals the query (the exact tier)", () => {
    // uFuzzy alone would highlight the owner "cli" at [0, 3]; the exact tier matched the last one.
    expect(highlightRanges("cli/cli", "cli")).toEqual([[4, 7]]);
    expect(highlightRanges("cli/cli", " CLI ")).toEqual([[4, 7]]);
    expect(highlightRanges("kubernetes/kubernetes/kubectl", "kubectl")).toEqual([[22, 29]]);
  });
});
