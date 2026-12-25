import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { PageErrorBoundary } from "./PageErrorBoundary.tsx";

function Broken(): never {
  throw new Error("boom");
}

test("a render error shows the page error box instead of the page", async () => {
  const screen = await render(
    <PageErrorBoundary>
      <p>before</p>
      <Broken />
    </PageErrorBoundary>,
  );
  const alert = screen.getByRole("alert");
  await expect.element(alert.getByText("Something went wrong on this page.")).toBeVisible();
  await expect.element(alert.getByText("Error: boom", { exact: true })).toBeVisible();
  await expect
    .element(screen.getByRole("link", { name: "Back to search" }))
    .toHaveAttribute("href", "/");
  await expect.element(screen.getByText("before")).not.toBeInTheDocument();
});

test("the error stays while the key is the same and clears when the key (path) changes", async () => {
  const screen = await render(
    <PageErrorBoundary key="/packages/a">
      <Broken />
    </PageErrorBoundary>,
  );
  await expect.element(screen.getByRole("alert")).toBeVisible();

  // Same page, children no longer throwing: the boundary still shows the error.
  await screen.rerender(
    <PageErrorBoundary key="/packages/a">
      <p>Page A</p>
    </PageErrorBoundary>,
  );
  await expect.element(screen.getByRole("alert")).toBeVisible();

  // Navigation: Layout keys the boundary by path, so a new path starts fresh.
  await screen.rerender(
    <PageErrorBoundary key="/packages/b">
      <p>Page B</p>
    </PageErrorBoundary>,
  );
  await expect.element(screen.getByText("Page B")).toBeVisible();
  await expect.element(screen.getByRole("alert")).not.toBeInTheDocument();
});
