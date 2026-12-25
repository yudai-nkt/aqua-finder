import { expect, test } from "vitest";
import { pickRandom } from "./pickRandom.ts";

test("rand 0 picks the first item, rand near 1 the last", () => {
  expect(pickRandom(["a", "b", "c"], () => 0)).toBe("a");
  expect(pickRandom(["a", "b", "c"], () => 0.999)).toBe("c");
});

test("empty array throws", () => {
  expect(() => pickRandom([])).toThrow();
});
