import { expect, test } from "vitest";
import { shuffle } from "./shuffle.ts";

test("returns every item once, in a new array, leaving the input alone", () => {
  const items = ["a", "b", "c", "d", "e"];
  const out = shuffle(items);
  expect(out).not.toBe(items);
  expect([...out].sort()).toEqual(items);
  expect(items).toEqual(["a", "b", "c", "d", "e"]);
});

test("swaps each place, from the end, with one chosen by rand (Fisher–Yates)", () => {
  // rand 0 always swaps with the first place: the first item ends up last.
  expect(shuffle(["a", "b", "c", "d"], () => 0)).toEqual(["b", "c", "d", "a"]);
  // rand near 1 always keeps each place.
  expect(shuffle(["a", "b", "c", "d"], () => 0.999)).toEqual(["a", "b", "c", "d"]);
});

test("an empty or one-item list comes back as is", () => {
  expect(shuffle([])).toEqual([]);
  expect(shuffle(["a"])).toEqual(["a"]);
});
