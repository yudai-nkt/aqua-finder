import { beforeEach, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { clearClipboard } from "../test/clipboard.ts";
import { aquaGenerateCommand, type GenerateFlags } from "../packages/commands.ts";
import { GENERATE_FLAGS_KEY } from "../packages/generateFlags.ts";
import { GenerateCommand } from "./GenerateCommand.tsx";

const name = "cli/cli";

beforeEach(async () => {
  // The flags persist across renders; start every test from the defaults.
  localStorage.setItem(GENERATE_FLAGS_KEY, JSON.stringify({ global: false, detail: false }));
  await clearClipboard();
});

async function renderWith(flags: GenerateFlags) {
  const screen = await render(<GenerateCommand name={name} />);
  if (flags.detail) await screen.getByRole("checkbox", { name: /--detail/ }).click();
  if (flags.global) await screen.getByRole("checkbox", { name: /-g$/ }).click();
  return screen;
}

test.each<GenerateFlags>([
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
  const screen = await render(<GenerateCommand name={name} />);
  const command = screen.getByText(aquaGenerateCommand(name), { exact: true }).element();
  expect(command.textContent).toBe(aquaGenerateCommand(name));
  // `content: "$ " / ""`: shown, but with empty alternative text for assistive technology.
  expect(getComputedStyle(command, "::before").content).toBe('"$ " / ""');
});
