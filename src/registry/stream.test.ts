import { expect, test } from "vitest";
import { parseEntry } from "./parse.ts";
import { splitEntries } from "./split.ts";
import { streamPackages } from "./stream.ts";
import { byteStream, chunksOf, collect, sampleText } from "./testUtils.ts";

test("streamPackages over 1-byte chunks yields the same packages as split+parse", async () => {
  const expected = (await collect(splitEntries(chunksOf(sampleText, 4096)))).map(parseEntry);
  const actual = await collect(streamPackages(byteStream(sampleText)));
  expect(actual.map((p) => p.name)).toEqual(expected.map((p) => p.name));
  expect(actual).toHaveLength(7);
});

test("multi-byte UTF-8 split across chunks decodes intact", async () => {
  const extra =
    "\n  - type: github_release\n    repo_owner: example\n    repo_name: nihongo\n    description: 日本語の説明 — ✓";
  const pkgs = await collect(streamPackages(byteStream(sampleText + extra)));
  expect(pkgs.at(-1)?.description).toBe("日本語の説明 — ✓");
});
