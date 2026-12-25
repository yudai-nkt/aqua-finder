import { expect, test } from "vitest";
import { emptyResultMessage } from "./emptyResultMessage.ts";

test("while loading it never claims absence", () => {
  expect(emptyResultMessage(false, 1234)).toBe(
    "Not found yet. Still loading (1,234 packages so far)…",
  );
});

test("after full load it asserts absence", () => {
  expect(emptyResultMessage(true, 2444)).toBe("Not in aqua-registry.");
});
