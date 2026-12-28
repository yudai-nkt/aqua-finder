import { expect, test } from "vitest";
import {
  aquaGenerateCommand,
  canInstall,
  miseUseCommand,
  packageUrl,
  pnpmAddCommand,
} from "./commands.ts";

test("aquaGenerateCommand defaults to -i only", () => {
  expect(aquaGenerateCommand("BurntSushi/ripgrep")).toBe("aqua generate -i BurntSushi/ripgrep");
});

test("aquaGenerateCommand puts -g after -i", () => {
  expect(aquaGenerateCommand("x/y", { global: true })).toBe("aqua generate -i -g x/y");
  expect(aquaGenerateCommand("x/y", { global: false })).toBe("aqua generate -i x/y");
});

test("packageUrl encodes each segment but keeps slashes", () => {
  expect(packageUrl("a/b c")).toBe("/packages/a/b%20c");
  expect(packageUrl("NetApp/trident/tridentctl")).toBe("/packages/NetApp/trident/tridentctl");
});

test("mise use", () => {
  expect(miseUseCommand("BurntSushi/ripgrep")).toBe("mise use aqua:BurntSushi/ripgrep");
  expect(miseUseCommand("kubernetes/kubernetes/kubectl", { global: true })).toBe(
    "mise use -g aqua:kubernetes/kubernetes/kubectl",
  );
});

test.each([
  // [name, latestCommands, dependency alias]
  ["cli/cli", ["gh"], "gh@"],
  ["BurntSushi/ripgrep", ["rg"], "rg@"],
  // Already named after its command: no alias.
  ["kubernetes/kubernetes/kubectl", ["kubectl"], ""],
  // Several commands: none of them names the package, so pnpm's default stays.
  ["owner/tools", ["foo", "bar"], ""],
  ["cli/cli", [], ""],
] as const)("pnpm add for %s with commands %o names the dependency %o", (name, commands, alias) => {
  expect(pnpmAddCommand(name, { global: false }, commands)).toBe(
    `pnpm add -D ${alias}aqua:${name}`,
  );
  expect(pnpmAddCommand(name, { global: true }, commands)).toBe(`pnpm add -g ${alias}aqua:${name}`);
});

test("pnpm add: -D by default, -g when global", () => {
  expect(pnpmAddCommand("cli/cli")).toBe("pnpm add -D aqua:cli/cli");
  expect(pnpmAddCommand("cli/cli", { global: true })).toBe("pnpm add -g aqua:cli/cli");
});

const repo = { owner: "o", name: "r" };
test.each([
  // [type, repo, mise, pnpm]
  ["github_release", repo, true, true],
  ["github_content", repo, true, false],
  ["github_archive", repo, true, false],
  ["http", repo, true, false],
  ["http", null, false, false],
  ["go_install", repo, false, false],
  ["go_build", repo, false, false],
  ["cargo", null, false, false],
  [null, repo, false, false],
  ["something_new", repo, false, false],
] as const)("canInstall %s (repo %o): mise %s, pnpm %s", (type, r, mise, pnpm) => {
  const pkg = { type, repo: r };
  expect(canInstall("aqua", pkg)).toBe(true);
  expect(canInstall("mise", pkg)).toBe(mise);
  expect(canInstall("pnpm", pkg)).toBe(pnpm);
});
