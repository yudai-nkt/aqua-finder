import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { SearchResults } from "./HomePage.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

/** 120 packages that all match "tool", and one that alone matches "lonely". */
const packages = [
  ...Array.from({ length: 120 }, (_, i) => testPackage(`owner-${i + 1}/tool-${i + 1}`)),
  testPackage("someone/lonely"),
];

const ui = (query: string, status: "loading" | "done" = "done") => (
  <FakeRegistryProvider value={fakeRegistry({ packages, status })}>
    <SearchResults query={query} />
  </FakeRegistryProvider>
);

test("shows the first 50 results and a button that shows 50 more, then the rest", async () => {
  const screen = await render(ui("tool"));
  // Each result row holds exactly one link, its name.
  const rows = screen.getByRole("list").getByRole("link");
  await expect.poll(() => rows.elements().length).toBe(50);

  await screen.getByRole("button", { name: "Show 50 more (120 total)" }).click();
  await expect.poll(() => rows.elements().length).toBe(100);

  await screen.getByRole("button", { name: "Show 20 more (120 total)" }).click();
  await expect.poll(() => rows.elements().length).toBe(120);
  await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
});

test("no button when every result already shows", async () => {
  const screen = await render(ui("lonely"));
  await expect.element(screen.getByRole("link", { name: "someone/lonely" })).toBeVisible();
  await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
});

test("a new query starts again from 50 results", async () => {
  const screen = await render(ui("tool"));
  // Each result row holds exactly one link, its name.
  const rows = screen.getByRole("list").getByRole("link");
  await screen.getByRole("button", { name: "Show 50 more (120 total)" }).click();
  await expect.poll(() => rows.elements().length).toBe(100);

  await screen.rerender(ui("tool-"));
  await expect.poll(() => rows.elements().length).toBe(50);
  await expect
    .element(screen.getByRole("button", { name: "Show 50 more (120 total)" }))
    .toBeVisible();
});

test("while the registry loads, the total is only the count so far", async () => {
  const screen = await render(ui("tool", "loading"));
  await expect
    .element(screen.getByRole("button", { name: "Show 50 more (120 so far)" }))
    .toBeVisible();
});
