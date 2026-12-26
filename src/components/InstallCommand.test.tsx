import { beforeEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { clearClipboard } from "../test/clipboard.ts";
import { aquaGenerateCommand, type GenerateFlags } from "../packages/commands.ts";
import { GENERATE_FLAGS_KEY } from "../packages/generateFlags.ts";
import { INSTALL_TOOL_KEY } from "../packages/installTool.ts";
import { testPackage } from "../packages/testPackage.ts";
import type { Package } from "../registry/types.ts";
import { InstallCommand } from "./InstallCommand.tsx";

const name = "cli/cli";
const pkg = testPackage(name);

const MISE_UNSUPPORTED = "mise's aqua backend can't install this package.";
const PNPM_UNSUPPORTED = "pnpm's aqua: protocol installs only GitHub release packages.";

beforeEach(async () => {
  // Both preferences persist across renders (and in memory, which a removed key falls back to),
  // so write the defaults rather than removing the keys.
  localStorage.setItem(GENERATE_FLAGS_KEY, JSON.stringify({ global: false, detail: false }));
  localStorage.setItem(INSTALL_TOOL_KEY, "aqua");
  await clearClipboard();
});

async function renderWith(flags: GenerateFlags) {
  const screen = await render(<InstallCommand pkg={pkg} />);
  if (flags.detail) await screen.getByRole("checkbox", { name: /--detail/ }).click();
  if (flags.global) await screen.getByRole("checkbox", { name: /-g$/ }).click();
  return screen;
}

test.each([
  { global: false, detail: false },
  { global: true, detail: false },
  { global: false, detail: true },
  { global: true, detail: true },
])("the command and the copied text match aquaGenerateCommand for %o", async (flags) => {
  const screen = await renderWith(flags);
  const expected = aquaGenerateCommand(name, flags);
  await expect
    .element(screen.getByRole("checkbox", { name: /--detail/ }))
    .toHaveProperty("checked", flags.detail);
  await expect
    .element(screen.getByRole("checkbox", { name: /-g$/ }))
    .toHaveProperty("checked", flags.global);
  await expect.element(screen.getByText(expected, { exact: true })).toBeVisible();

  await screen.getByRole("button", { name: `Copy aqua generate command for ${name}` }).click();
  await expect.poll(() => navigator.clipboard.readText()).toBe(expected);
});

test("the $ prompt is a ::before decoration, not part of the command text", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  const command = screen.getByText(aquaGenerateCommand(name), { exact: true }).element();
  expect(command.textContent).toBe(aquaGenerateCommand(name));
  // `content: "$ " / ""`: shown, but with empty alternative text for assistive technology.
  expect(getComputedStyle(command, "::before").content).toBe('"$ " / ""');
});

test("mise and pnpm tabs show and copy their command; -g carries over, --detail is aqua only", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  await expect
    .element(screen.getByRole("tab", { name: "aqua" }))
    .toHaveAttribute("aria-selected", "true");
  await screen.getByRole("checkbox", { name: /-g$/ }).click();

  await screen.getByRole("tab", { name: "mise" }).click();
  await expect.element(screen.getByText("mise use -g aqua:cli/cli", { exact: true })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: /--detail/ }).query()).toBeNull();
  await expect.element(screen.getByRole("checkbox", { name: /-g$/ })).toBeChecked();
  await screen.getByRole("button", { name: `Copy mise use command for ${name}` }).click();
  await expect.poll(() => navigator.clipboard.readText()).toBe("mise use -g aqua:cli/cli");

  await screen.getByRole("tab", { name: "pnpm" }).click();
  await expect.element(screen.getByText("pnpm add -g aqua:cli/cli", { exact: true })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: /--detail/ }).query()).toBeNull();
  await screen.getByRole("button", { name: `Copy pnpm add command for ${name}` }).click();
  await expect.poll(() => navigator.clipboard.readText()).toBe("pnpm add -g aqua:cli/cli");

  // Unticking -g on pnpm is the shared toggle: aqua follows.
  await screen.getByRole("checkbox", { name: /-g$/ }).click();
  await expect.element(screen.getByText("pnpm add -D aqua:cli/cli", { exact: true })).toBeVisible();
  await screen.getByRole("tab", { name: "aqua" }).click();
  await expect.element(screen.getByText("aqua generate -i cli/cli", { exact: true })).toBeVisible();
});

test("the chosen tab is stored and opens first on the next render", async () => {
  const first = await render(<InstallCommand pkg={pkg} />);
  await first.getByRole("tab", { name: "mise" }).click();
  await expect.poll(() => localStorage.getItem(INSTALL_TOOL_KEY)).toBe("mise");
  await first.unmount();

  const second = await render(<InstallCommand pkg={pkg} />);
  await expect
    .element(second.getByRole("tab", { name: "mise" }))
    .toHaveAttribute("aria-selected", "true");
  await expect.element(second.getByText("mise use aqua:cli/cli", { exact: true })).toBeVisible();
});

test("arrow keys switch tabs and persist the choice", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  (screen.getByRole("tab", { name: "aqua" }).element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect
    .element(screen.getByRole("tab", { name: "mise" }))
    .toHaveAttribute("aria-selected", "true");
  await expect.element(screen.getByRole("tab", { name: "mise" })).toHaveFocus();
  await expect.poll(() => localStorage.getItem(INSTALL_TOOL_KEY)).toBe("mise");
});

async function expectTab(
  target: Pick<Package, "name" | "type" | "repo">,
  tool: "mise" | "pnpm",
  expected: { text: string; copy: boolean },
) {
  localStorage.setItem(INSTALL_TOOL_KEY, tool);
  const screen = await render(<InstallCommand pkg={target} />);
  await expect.element(screen.getByText(expected.text, { exact: true })).toBeVisible();
  const copy = screen.getByRole("button", { name: new RegExp(`^Copy ${tool}`) });
  if (expected.copy) await expect.element(copy).toBeVisible();
  else expect(copy.query()).toBeNull();
  await screen.unmount();
}

test("unsupported tools show the reason instead of a command", async () => {
  const bat = testPackage("crates.io/bat", { type: "cargo" });
  await expectTab(bat, "mise", { text: MISE_UNSUPPORTED, copy: false });
  await expectTab(bat, "pnpm", { text: PNPM_UNSUPPORTED, copy: false });

  const op = testPackage("1password/cli", { type: "http", repo: null });
  await expectTab(op, "mise", { text: MISE_UNSUPPORTED, copy: false });

  const vault = testPackage("hashicorp/vault", {
    type: "http",
    repo: { owner: "hashicorp", name: "vault" },
  });
  await expectTab(vault, "mise", { text: "mise use aqua:hashicorp/vault", copy: true });
  await expectTab(vault, "pnpm", { text: PNPM_UNSUPPORTED, copy: false });
});
