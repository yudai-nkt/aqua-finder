import { expect, test } from "vitest";
import { aquaGenerateCommand, aquaYamlLine, packageUrl } from "./commands.ts";

test("aquaGenerateCommand", () => {
  expect(aquaGenerateCommand("BurntSushi/ripgrep")).toBe("aqua g -i BurntSushi/ripgrep");
});

test("aquaYamlLine omits the unknown version", () => {
  expect(aquaYamlLine("BurntSushi/ripgrep")).toBe("- name: BurntSushi/ripgrep");
});

test("packageUrl encodes each segment but keeps slashes", () => {
  expect(packageUrl("a/b c")).toBe("/packages/a/b%20c");
  expect(packageUrl("NetApp/trident/tridentctl")).toBe("/packages/NetApp/trident/tridentctl");
});
