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

test("mise use", () => {
  expect(miseUseCommand("BurntSushi/ripgrep")).toBe("mise use aqua:BurntSushi/ripgrep");
  expect(miseUseCommand("kubernetes/kubernetes/kubectl", { global: true, detail: true })).toBe(
    "mise use -g aqua:kubernetes/kubernetes/kubectl",
  );
});

test("pnpm add: -D by default, -g when global", () => {
  expect(pnpmAddCommand("cli/cli")).toBe("pnpm add -D aqua:cli/cli");
  expect(pnpmAddCommand("cli/cli", { global: true, detail: true })).toBe(
    "pnpm add -g aqua:cli/cli",
  );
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
