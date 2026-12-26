import { expect, test } from "vitest";
import { CopyButton } from "../components/CopyButton.tsx";
import { Layout } from "../pages/Layout.tsx";

// The browser project must compile components as vite.config.ts does: the React Compiler once
// caused a regression that only it could reproduce. Compiled components allocate a memo cache
// with `_c(n)` from react/compiler-runtime.
test("components under test are compiled by the React Compiler", () => {
  expect(String(CopyButton)).toMatch(/\b_c\(\d+\)/);
  // Layout keeps the Random mark with an effect; a compiler bail-out would go unnoticed.
  expect(String(Layout)).toMatch(/\b_c\(\d+\)/);
});
