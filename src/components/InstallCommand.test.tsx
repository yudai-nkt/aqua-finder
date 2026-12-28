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
// cli/cli installs gh: pnpm would name the dependency "cli", so its command adds a gh@ alias.
const pkg = testPackage(name, { latestCommands: ["gh"] });

const MISE_UNSUPPORTED = "mise's aqua backend can't install this package.";
const PNPM_UNSUPPORTED = "pnpm's aqua: protocol installs only GitHub release packages.";

beforeEach(async () => {
  // Both preferences persist across renders (and in memory, which a removed key falls back to),
  // so write the defaults rather than removing the keys.
  localStorage.setItem(GENERATE_FLAGS_KEY, JSON.stringify({ global: false }));
  localStorage.setItem(INSTALL_TOOL_KEY, "aqua");
  await clearClipboard();
});

const globalSwitch = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole("switch", { name: "Install globally" });

test.each([{ global: false }, { global: true }])(
  "the command and the copied text match aquaGenerateCommand for %o",
  async (flags: GenerateFlags) => {
    const screen = await render(<InstallCommand pkg={pkg} />);
    if (flags.global) await globalSwitch(screen).click();
    const expected = aquaGenerateCommand(name, flags);
    await expect.element(globalSwitch(screen)).toHaveProperty("checked", flags.global);
    await expect.element(screen.getByText(expected, { exact: true })).toBeVisible();

    await screen.getByRole("button", { name: `Copy aqua generate command for ${name}` }).click();
    await expect.poll(() => navigator.clipboard.readText()).toBe(expected);
  },
);

// Content widths of the detail page at 1280px, 375px and 320px (24px gutters).
test.each([960, 327])(
  "in %ipx one -g switch sits at the end of the tabs' row, outside the tab list and every panel",
  async (width) => {
    const screen = await render(
      <div style={{ width }}>
        <InstallCommand pkg={pkg} />
      </div>,
    );
    const switchEl = globalSwitch(screen).element();
    const tabList = screen.getByRole("tablist", { name: "Install with" }).element();
    expect(tabList.contains(switchEl)).toBe(false);
    expect(screen.getByRole("tabpanel").getByRole("switch").query()).toBeNull();
    // Same row, to the right of the tabs, its right edge on the section's.
    const list = tabList.getBoundingClientRect();
    const label = switchEl.closest("label")!.getBoundingClientRect();
    const root = screen.container.firstElementChild!.getBoundingClientRect();
    expect(label.top).toBeLessThan(list.bottom);
    expect(label.bottom).toBeGreaterThan(list.top);
    expect(switchEl.getBoundingClientRect().left).toBeGreaterThan(list.right - 1);
    expect(Math.round(label.right)).toBe(Math.round(root.right));
    expect(screen.getByText(/--detail/).query()).toBeNull();
    expect(screen.getByRole("checkbox").query()).toBeNull();
  },
);

test("in 327px the copy button is a 44px icon, leaving the rest of the row to the command", async () => {
  const screen = await render(
    <div style={{ width: 327 }}>
      <InstallCommand pkg={pkg} />
    </div>,
  );
  const copy = screen.getByRole("button", { name: `Copy aqua generate command for ${name}` });
  expect(copy.element().getBoundingClientRect().width).toBe(44);
  expect(copy.element().textContent).toBe("");
});

test("in 272px the switch wraps above the tabs, which keep the row's underline", async () => {
  const screen = await render(
    <div style={{ width: 272 }}>
      <InstallCommand pkg={pkg} />
    </div>,
  );
  const tabList = screen.getByRole("tablist", { name: "Install with" }).element();
  const bar = tabList.parentElement!.getBoundingClientRect();
  const list = tabList.getBoundingClientRect();
  const label = globalSwitch(screen).element().closest("label")!.getBoundingClientRect();
  expect(label.bottom).toBeLessThanOrEqual(list.top + 1);
  expect(Math.round(list.bottom)).toBe(Math.round(bar.bottom - 1));
});

test("the command block is white with a border, and a copy turns the check the accent color", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  const command = screen.getByText(aquaGenerateCommand(name), { exact: true }).element();
  const block = getComputedStyle(command.parentElement!);
  expect(block.backgroundColor).toBe("rgb(255, 255, 255)");
  expect(`${block.borderTopWidth} ${block.borderTopStyle} ${block.borderTopColor}`).toBe(
    "1px solid rgb(228, 228, 231)",
  );
  expect(getComputedStyle(command).color).toBe("rgb(24, 24, 27)");

  await screen.getByRole("button", { name: `Copy aqua generate command for ${name}` }).click();
  const copied = screen.getByRole("button", { name: /^Copied: / });
  await expect.element(copied).toBeVisible();
  const check = copied.element().querySelector(".tabler-icon-check")!;
  await expect.poll(() => getComputedStyle(check).color).toBe("rgb(14, 116, 144)");
});

test("the $ prompt is a ::before decoration, not part of the command text", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  const command = screen.getByText(aquaGenerateCommand(name), { exact: true }).element();
  expect(command.textContent).toBe(aquaGenerateCommand(name));
  // `content: "$ " / ""`: shown, but with empty alternative text for assistive technology.
  expect(getComputedStyle(command, "::before").content).toBe('"$ " / ""');
});

test("mise and pnpm tabs show and copy their command; -g applies to every tool", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  await expect
    .element(screen.getByRole("tab", { name: "aqua" }))
    .toHaveAttribute("aria-selected", "true");
  await globalSwitch(screen).click();

  await screen.getByRole("tab", { name: "mise" }).click();
  await expect.element(screen.getByText("mise use -g aqua:cli/cli", { exact: true })).toBeVisible();
  await expect.element(globalSwitch(screen)).toBeChecked();
  await screen.getByRole("button", { name: `Copy mise use command for ${name}` }).click();
  await expect.poll(() => navigator.clipboard.readText()).toBe("mise use -g aqua:cli/cli");

  await screen.getByRole("tab", { name: "pnpm" }).click();
  await expect
    .element(screen.getByText("pnpm add -g gh@aqua:cli/cli", { exact: true }))
    .toBeVisible();
  await screen.getByRole("button", { name: `Copy pnpm add command for ${name}` }).click();
  await expect.poll(() => navigator.clipboard.readText()).toBe("pnpm add -g gh@aqua:cli/cli");

  // Turning -g off on pnpm turns it off for aqua too.
  await globalSwitch(screen).click();
  await expect
    .element(screen.getByText("pnpm add -D gh@aqua:cli/cli", { exact: true }))
    .toBeVisible();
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
  target: Pick<Package, "name" | "type" | "repo" | "latestCommands">,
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

test("the switch's off track has 3:1 contrast against the page (WCAG 1.4.11)", async () => {
  const screen = await render(<InstallCommand pkg={pkg} />);
  const track = getComputedStyle(globalSwitch(screen).element()).backgroundColor;
  const ground = getComputedStyle(document.body).backgroundColor;
  expect(contrast(track, ground)).toBeGreaterThanOrEqual(3);
});

/** WCAG 2 contrast ratio of two opaque rgb() colors. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = c
      .match(/\d+(\.\d+)?/g)!
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}
