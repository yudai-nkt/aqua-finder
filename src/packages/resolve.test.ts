import { expect, test } from "vitest";
import { resolvePackage } from "./resolve.ts";
import { testPackage as p } from "./testPackage.ts";

const pkgs = [
  p("BurntSushi/ripgrep"),
  p("goss-org/goss/dcgoss", { aliases: ["aelsabbahy/goss/dcgoss"] }),
];

test("found while loading", () => {
  expect(resolvePackage(pkgs, false, "BurntSushi/ripgrep")).toEqual({
    kind: "found",
    pkg: pkgs[0],
  });
});

test("missing while loading is pending", () => {
  expect(resolvePackage(pkgs, false, "x/y")).toEqual({ kind: "pending" });
});

test("missing when done is notFound", () => {
  expect(resolvePackage(pkgs, true, "x/y")).toEqual({ kind: "notFound" });
});

test("lookup is case-sensitive", () => {
  expect(resolvePackage(pkgs, true, "burntsushi/ripgrep")).toEqual({ kind: "notFound" });
});

test("alias names resolve to their package", () => {
  expect(resolvePackage(pkgs, true, "aelsabbahy/goss/dcgoss")).toEqual({
    kind: "found",
    pkg: pkgs[1],
  });
});
