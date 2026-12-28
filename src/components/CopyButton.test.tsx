import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { clearClipboard } from "../test/clipboard.ts";
import { CopyButton } from "./CopyButton.tsx";

const text = "aqua generate -i cli/cli";

beforeEach(clearClipboard);
afterEach(() => {
  vi.restoreAllMocks();
});

async function renderButton() {
  const screen = await render(
    <>
      <CopyButton text={text} ariaLabel="Copy command">
        Copy
      </CopyButton>
      <button type="button">Elsewhere</button>
    </>,
  );
  return { screen, button: screen.getByRole("button", { name: "Copy command" }) };
}

test("copies the text and says Copied without changing its width", async () => {
  const { screen, button } = await renderButton();
  await expect.element(button.getByText("Copy", { exact: true })).toBeVisible();
  const width = button.element().getBoundingClientRect().width;

  await button.click();
  await expect.poll(() => navigator.clipboard.readText()).toBe(text);
  const copied = screen.getByRole("button", { name: `Copied: ${text}` });
  await expect.element(copied.getByText("Copied", { exact: true })).toBeVisible();
  await expect.element(copied.getByText("Copy", { exact: true })).not.toBeVisible();
  expect(copied.element().getBoundingClientRect().width).toBe(width);
});

test("goes back to Copy when it loses focus", async () => {
  const { screen, button } = await renderButton();
  await button.click();
  await expect.element(screen.getByRole("button", { name: `Copied: ${text}` })).toBeVisible();

  await screen.getByRole("button", { name: "Elsewhere" }).click();
  await expect.element(button).toBeVisible();
  await expect.element(button.getByText("Copy", { exact: true })).toBeVisible();
});

test("says Copy failed when the clipboard refuses, at the same width", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("denied"));
  const { screen, button } = await renderButton();
  const width = button.element().getBoundingClientRect().width;

  await button.click();
  const failed = screen.getByRole("button", { name: `Copy failed: ${text}` });
  await expect.element(failed.getByText("Copy failed", { exact: true })).toBeVisible();
  expect(failed.element().getBoundingClientRect().width).toBe(width);
});

/** The icons the button shows: Tabler marks each svg with tabler-icon-<name>. */
const visibleIcons = (el: Element) =>
  [...el.querySelectorAll("svg")]
    .filter((svg) => svg.checkVisibility({ visibilityProperty: true }))
    .map((svg) => [...svg.classList].find((c) => c.startsWith("tabler-icon-")));

test("without children it is a 44px square icon that turns into a check when copied", async () => {
  const screen = await render(<CopyButton text={text} ariaLabel="Copy command" />);
  const button = screen.getByRole("button", { name: "Copy command" });
  const box = button.element().getBoundingClientRect();
  expect([box.width, box.height]).toEqual([44, 44]);
  expect(button.element().textContent).toBe("");
  expect(visibleIcons(button.element())).toEqual(["tabler-icon-copy"]);

  await button.click();
  await expect.poll(() => navigator.clipboard.readText()).toBe(text);
  const copied = screen.getByRole("button", { name: `Copied: ${text}` });
  await expect.poll(() => visibleIcons(copied.element())).toEqual(["tabler-icon-check"]);
  expect(copied.element().getBoundingClientRect().width).toBe(44);
});

test("without children a refused copy shows a cross, still named Copy failed", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("denied"));
  const screen = await render(<CopyButton text={text} ariaLabel="Copy command" />);
  await screen.getByRole("button", { name: "Copy command" }).click();
  const failed = screen.getByRole("button", { name: `Copy failed: ${text}` });
  await expect.poll(() => visibleIcons(failed.element())).toEqual(["tabler-icon-x"]);
});

test("goes back to Copy 2 seconds after copying, without losing focus", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const { screen, button } = await renderButton();
    await button.click();
    const copied = screen.getByRole("button", { name: `Copied: ${text}` });
    await expect.element(copied).toBeVisible();

    vi.advanceTimersByTime(1999);
    await expect.element(copied).toBeVisible();
    vi.advanceTimersByTime(1);
    await expect.element(button).toBeVisible();
    await expect.element(button).toHaveFocus();
  } finally {
    vi.useRealTimers();
  }
});
