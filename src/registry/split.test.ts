import { describe, expect, test } from "vitest";
import { splitEntries } from "./split.ts";
import { chunksOf, collect, sampleText } from "./testUtils.ts";

describe("splitEntries", () => {
  test("splits fixture into 7 entries", async () => {
    expect(await collect(splitEntries(chunksOf(sampleText, 4096)))).toHaveLength(7);
  });

  test('each entry starts with "  - "', async () => {
    for (const e of await collect(splitEntries(chunksOf(sampleText, 4096)))) {
      expect(e.startsWith("  - ")).toBe(true);
    }
  });

  test("skips header lines", async () => {
    for (const e of await collect(splitEntries(chunksOf(sampleText, 4096)))) {
      expect(e).not.toContain("packages:");
      expect(e).not.toContain("Don't edit registry.yaml");
    }
  });

  test("same result when text arrives one character per chunk", async () => {
    const whole = await collect(splitEntries(chunksOf(sampleText, sampleText.length)));
    const tiny = await collect(splitEntries(chunksOf(sampleText, 1)));
    expect(tiny).toEqual(whole);
  });
});
