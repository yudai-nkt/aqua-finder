import { expect, test } from "vitest";
import { parseGenerateFlags } from "./generateFlags.ts";

const defaults = { global: false };

test("missing or invalid storage yields defaults", () => {
  expect(parseGenerateFlags(null)).toEqual(defaults);
  expect(parseGenerateFlags("{")).toEqual(defaults);
  expect(parseGenerateFlags("[]")).toEqual(defaults);
});

test("stored global is read; a detail flag left from earlier versions is dropped", () => {
  expect(parseGenerateFlags('{"global":true}')).toEqual({ global: true });
  expect(parseGenerateFlags('{"global":true,"detail":true}')).toEqual({ global: true });
  expect(parseGenerateFlags('{"detail":true}')).toEqual(defaults);
});

test("non-boolean values are ignored", () => {
  expect(parseGenerateFlags('{"global":"yes"}')).toEqual(defaults);
});
