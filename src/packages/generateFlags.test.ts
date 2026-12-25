import { expect, test } from "vitest";
import { parseGenerateFlags } from "./generateFlags.ts";

const defaults = { global: false, detail: false };

test("missing or invalid storage yields defaults", () => {
  expect(parseGenerateFlags(null)).toEqual(defaults);
  expect(parseGenerateFlags("{")).toEqual(defaults);
  expect(parseGenerateFlags("[]")).toEqual(defaults);
});

test("stored booleans are read, missing keys default to false", () => {
  expect(parseGenerateFlags('{"global":true}')).toEqual({ global: true, detail: false });
  expect(parseGenerateFlags('{"global":false,"detail":true}')).toEqual({
    global: false,
    detail: true,
  });
});

test("non-boolean values are ignored", () => {
  expect(parseGenerateFlags('{"global":"yes","detail":1}')).toEqual(defaults);
});
