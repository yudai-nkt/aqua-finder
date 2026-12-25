import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Highlight } from "./Highlight.tsx";

const accent = () => {
  // The accent token, resolved to the rgb() form getComputedStyle reports.
  const probe = document.createElement("span");
  probe.style.color = "var(--color-accent)";
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
};

test("wraps exactly the ranged text in marks and keeps the whole text", async () => {
  const screen = await render(
    <p data-testid="out">
      <Highlight
        text="ripgrep recursively searches directories for a regex pattern"
        ranges={[
          [0, 7],
          [47, 52],
        ]}
      />
    </p>,
  );
  const out = screen.getByTestId("out").element();
  expect(out.textContent).toBe("ripgrep recursively searches directories for a regex pattern");
  expect(Array.from(out.querySelectorAll("mark"), (m) => m.textContent)).toEqual([
    "ripgrep",
    "regex",
  ]);
});

test("renders plain text without marks when there are no ranges", async () => {
  const screen = await render(
    <p data-testid="out">
      <Highlight text="cli/cli" ranges={[]} />
    </p>,
  );
  const out = screen.getByTestId("out").element();
  expect(out.textContent).toBe("cli/cli");
  expect(out.querySelector("mark")).toBeNull();
});

test("marks are bold, accent-colored, on the highlight tint", async () => {
  const screen = await render(
    <p data-testid="out" style={{ color: "rgb(1, 2, 3)", fontWeight: 400 }}>
      <Highlight text="BurntSushi/ripgrep" ranges={[[11, 18]]} />
    </p>,
  );
  const mark = screen.getByTestId("out").element().querySelector("mark")!;
  const style = getComputedStyle(mark);
  expect(style.fontWeight).toBe("700");
  expect(style.color).toBe(accent());
  expect(style.backgroundColor).toBe("rgb(207, 250, 254)");
});

test("a link around it keeps the whole text as its accessible name", async () => {
  const screen = await render(
    <a href="/pkgs/BurntSushi/ripgrep">
      <Highlight text="BurntSushi/ripgrep" ranges={[[11, 18]]} />
    </a>,
  );
  await expect
    .element(screen.getByRole("link", { name: "BurntSushi/ripgrep", exact: true }))
    .toBeVisible();
});
