import { route, RouteDisplay, type RouteComponentProps } from "@funstack/router";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useArrivedViaRandom } from "../random/arrivedViaRandom.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { Layout, type LayoutState } from "./Layout.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

type Props = RouteComponentProps<Record<string, never>, LayoutState>;

function Page() {
  return <p>{useArrivedViaRandom() ? "Page sees Random" : "Page sees no Random"}</p>;
}

/** Renders the layout around a page reporting what it reads, with the given route props. */
async function renderLayout({ state, info }: Pick<Props, "state" | "info">) {
  const setStateSync = vi.fn<Props["setStateSync"]>();
  const props: Props = {
    route: {} as Props["route"],
    params: {},
    state,
    setState: async () => {},
    setStateSync,
    resetState: async () => {},
    resetStateSync: () => {},
    info,
    isPending: false,
  };
  // A router supplies the location (useLocation's entryId is the current entry); the route props
  // are the test's own, so each case controls state and info directly.
  const routes = [
    route({
      path: "/*",
      component: () => <Layout {...props} />,
      children: [route({ path: "/*", component: Page })],
    }),
  ];
  const screen = await render(
    <FakeRegistryProvider value={fakeRegistry()}>
      <RouteDisplay routes={routes} />
    </FakeRegistryProvider>,
  );
  return { screen, setStateSync };
}

const header = (screen: Awaited<ReturnType<typeof renderLayout>>["screen"]) =>
  screen.getByRole("banner");

test("arriving from Random offers Roll again and keeps the mark in the entry's state", async () => {
  const { screen, setStateSync } = await renderLayout({
    state: undefined,
    info: { arrivedVia: "random" },
  });
  const roll = header(screen).getByRole("link", { name: "Roll again" });
  await expect.element(roll).toBeVisible();
  await expect.element(roll).toHaveAttribute("href", "/random");
  await expect.element(screen.getByText("Page sees Random")).toBeVisible();
  expect(setStateSync).toHaveBeenCalledExactlyOnceWith({ arrivedVia: "random" });
});

test("revisiting an entry marked in its state offers Roll again without writing it again", async () => {
  const { screen, setStateSync } = await renderLayout({
    state: { arrivedVia: "random" },
    info: undefined,
  });
  await expect.element(header(screen).getByRole("link", { name: "Roll again" })).toBeVisible();
  await expect.element(screen.getByText("Page sees Random")).toBeVisible();
  expect(setStateSync).not.toHaveBeenCalled();
});

test("an entry marked in its state and by info writes nothing more", async () => {
  const { screen, setStateSync } = await renderLayout({
    state: { arrivedVia: "random" },
    info: { arrivedVia: "random" },
  });
  await expect.element(header(screen).getByRole("link", { name: "Roll again" })).toBeVisible();
  expect(setStateSync).not.toHaveBeenCalled();
});

test.for([
  ["no info", undefined],
  ["another info", { arrivedVia: "search" }],
  ["a bare string", "random"],
  ["null", null],
] as const)("%s offers Roll the dice and writes nothing", async ([, info]) => {
  const { screen, setStateSync } = await renderLayout({ state: undefined, info });
  const roll = header(screen).getByRole("link", { name: "Roll the dice" });
  await expect.element(roll).toBeVisible();
  await expect.element(roll).toHaveAttribute("href", "/random");
  // Roll again may stay in the DOM, invisible, to hold the width: it is no link name.
  await expect
    .element(header(screen).getByRole("link", { name: "Roll again" }))
    .not.toBeInTheDocument();
  await expect.element(screen.getByText("Page sees no Random")).toBeVisible();
  expect(setStateSync).not.toHaveBeenCalled();
});

test("Roll again is told apart by a soft accent, Roll the dice is not", async () => {
  const marked = await renderLayout({ state: { arrivedVia: "random" }, info: undefined });
  const again = marked.screen.getByRole("link", { name: "Roll again" });
  await expect.element(again).toBeVisible();
  const againStyle = getComputedStyle(again.element());
  marked.screen.unmount();

  const plain = await renderLayout({ state: undefined, info: undefined });
  const dice = plain.screen.getByRole("link", { name: "Roll the dice" });
  await expect.element(dice).toBeVisible();
  const diceStyle = getComputedStyle(dice.element());

  // The soft accent: tinted background, accent text and border, where Roll the dice has none.
  expect(againStyle.backgroundColor).not.toBe(diceStyle.backgroundColor);
  expect(againStyle.color).not.toBe(diceStyle.color);
  expect(againStyle.borderTopColor).not.toBe(diceStyle.borderTopColor);
});

test("the footer links to the license and no longer names the registry ref", async () => {
  const { screen } = await renderLayout({ state: undefined, info: undefined });
  const footer = screen.getByRole("contentinfo");
  const license = footer.getByRole("link", { name: "MIT License" });
  await expect.element(license).toBeVisible();
  await expect
    .element(license)
    .toHaveAttribute("href", "https://github.com/yudai-nkt/aqua-finder/blob/main/LICENSE.md");
  await expect.element(footer).not.toHaveTextContent("registry:");
});

test("the footer is white like the header and names the site above the disclaimer", async () => {
  const { screen } = await renderLayout({ state: undefined, info: undefined });
  const footer = screen.getByRole("contentinfo");
  const name = footer.getByText("Aqua Finder", { exact: true });
  await expect.element(name).toBeVisible();
  const disclaimer = footer.getByText(/unofficial tool/);
  expect(name.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
    disclaimer.element().getBoundingClientRect().top,
  );
  expect(getComputedStyle(footer.element()).backgroundColor).toBe(
    getComputedStyle(header(screen).element()).backgroundColor,
  );
});

test("Roll the dice and Roll again keep one width, with the die and label in place", async () => {
  const measure = async (state: LayoutState | undefined, name: string) => {
    const { screen } = await renderLayout({ state, info: undefined });
    const link = header(screen).getByRole("link", { name });
    await expect.element(link).toBeVisible();
    const box = link.element().getBoundingClientRect();
    const label = header(screen).getByText(name, { exact: true }).element().getBoundingClientRect();
    const icons = [...link.element().querySelectorAll("svg")].filter(
      (svg) => getComputedStyle(svg).visibility === "visible",
    ).length;
    const result = { width: box.width, labelStart: label.left - box.left, icons };
    screen.unmount();
    return result;
  };
  const dice = await measure(undefined, "Roll the dice");
  const again = await measure({ arrivedVia: "random" }, "Roll again");
  expect(again.width).toBe(dice.width);
  expect(again.labelStart).toBe(dice.labelStart);
  // Roll again marks "once more" with a refresh icon after its label.
  expect(dice.icons).toBe(1);
  expect(again.icons).toBe(2);
});
