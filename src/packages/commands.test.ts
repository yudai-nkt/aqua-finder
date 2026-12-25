import { expect, test } from "vitest";
import { aquaGenerateCommand, packageUrl } from "./commands.ts";

test("aquaGenerateCommand defaults to -i only", () => {
  expect(aquaGenerateCommand("BurntSushi/ripgrep")).toBe("aqua generate -i BurntSushi/ripgrep");
});

test("aquaGenerateCommand orders flags -i, -g, --detail", () => {
  expect(aquaGenerateCommand("x/y", { global: true, detail: true })).toBe(
    "aqua generate -i -g --detail x/y",
  );
  expect(aquaGenerateCommand("x/y", { global: false, detail: true })).toBe(
    "aqua generate -i --detail x/y",
  );
  expect(aquaGenerateCommand("x/y", { global: true, detail: false })).toBe(
    "aqua generate -i -g x/y",
  );
});

test("packageUrl encodes each segment but keeps slashes", () => {
  expect(packageUrl("a/b c")).toBe("/packages/a/b%20c");
  expect(packageUrl("NetApp/trident/tridentctl")).toBe("/packages/NetApp/trident/tridentctl");
});
