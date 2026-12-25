import { expect, test } from "vitest";
import { decodePackageName } from "./packageName.ts";

test("decodes each segment and drops a trailing slash", () => {
  expect(decodePackageName("a/b%20c/")).toBe("a/b c");
});

test("malformed escapes fall back to the raw segment instead of throwing", () => {
  expect(decodePackageName("foo%zz/bar")).toBe("foo%zz/bar");
});
