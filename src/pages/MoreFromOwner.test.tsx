import { Suspense } from "react";
import { expect, test, vi } from "vitest";
import type { Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import type { Package } from "../registry/types.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { MoreFromOwner } from "./PackagePage.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

const registry = [
  testPackage("hashicorp/terraform", { description: "Infrastructure as code" }),
  testPackage("hashicorp/vault", { description: "Secrets management" }),
  testPackage("hashicorp/packer"),
  testPackage("sharkdp/bat"),
  testPackage("crates.io/eza"),
  testPackage("crates.io/bat"),
];

async function renderSection(name: string, complete: Promise<readonly Package[]>) {
  return render(
    <FakeRegistryProvider value={fakeRegistry({ complete })}>
      <Suspense fallback={<p>Waiting</p>}>
        <MoreFromOwner name={name} />
        <p>Settled</p>
      </Suspense>
    </FakeRegistryProvider>,
  );
}

test("lists the owner's other packages, each linking to its page", async () => {
  const screen = await renderSection("hashicorp/terraform", Promise.resolve(registry));
  const section = screen.getByRole("region", { name: "More from hashicorp" });
  await expect.element(section).toBeVisible();
  const links = section.getByRole("link").elements() as HTMLAnchorElement[];
  expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
    // The heading names the owner, so the cards don't repeat it.
    ["packer", "/packages/hashicorp/packer"],
    ["vault", "/packages/hashicorp/vault"],
  ]);
  await expect.element(section.getByText("Secrets management")).toBeVisible();
  await expect.element(section.getByText("Infrastructure as code")).not.toBeInTheDocument();
});

test("renders nothing when the owner has no other package", async () => {
  const screen = await renderSection("sharkdp/bat", Promise.resolve(registry));
  await expect.element(screen.getByText("Settled")).toBeVisible();
  expect(screen.getByRole("region").elements()).toHaveLength(0);
});

test("crates.io packages are not listed as one owner's", async () => {
  const screen = await renderSection("crates.io/eza", Promise.resolve(registry));
  await expect.element(screen.getByText("Settled")).toBeVisible();
  expect(screen.getByRole("region").elements()).toHaveLength(0);
});

test("waits for the whole registry", async () => {
  const screen = await renderSection("hashicorp/terraform", new Promise(() => {}));
  await expect.element(screen.getByText("Waiting")).toBeVisible();
  expect(screen.getByRole("region").elements()).toHaveLength(0);
});

const many = Array.from({ length: 9 }, (_, i) => testPackage(`suzuki-shunsuke/tool-${i + 1}`));
const linkNames = (section: Locator) =>
  (section.getByRole("link").elements() as HTMLElement[]).map((a) => a.textContent);

test("six others are all shown, with no button", async () => {
  const screen = await renderSection("suzuki-shunsuke/tool-1", Promise.resolve(many.slice(0, 7)));
  const section = screen.getByRole("region", { name: "More from suzuki-shunsuke" });
  await expect.element(section).toBeVisible();
  expect(linkNames(section)).toEqual([2, 3, 4, 5, 6, 7].map((i) => `tool-${i}`));
  expect(section.getByRole("button").elements()).toHaveLength(0);
});

test("seven or more show five, and Show all takes the sixth place", async () => {
  const screen = await renderSection("suzuki-shunsuke/tool-1", Promise.resolve(many));
  const section = screen.getByRole("region", { name: "More from suzuki-shunsuke" });
  await expect.element(section).toBeVisible();
  expect(linkNames(section)).toEqual([2, 3, 4, 5, 6].map((i) => `tool-${i}`));

  // The button is the list's sixth item, so it fills a card's place in the grid.
  const items = section.getByRole("listitem").elements();
  expect(items).toHaveLength(6);
  const toggle = section.getByRole("button", { name: /^Show all 8/ });
  expect(items[5]!.contains(toggle.element())).toBe(true);
  const [card, button] = [items[0]!.getBoundingClientRect(), items[5]!.getBoundingClientRect()];
  expect(button.width).toBeCloseTo(card.width, 0);
  expect(toggle.element().textContent).toBe("Show all 8, 3 more");

  await toggle.click();
  await expect.element(section.getByRole("link", { name: "tool-9" })).toBeVisible();
  expect(linkNames(section)).toEqual([2, 3, 4, 5, 6, 7, 8, 9].map((i) => `tool-${i}`));
  expect(section.getByRole("button").elements()).toHaveLength(0);
  // Focus moves to the first card the button revealed, not to the page.
  await expect.element(section.getByRole("link", { name: "tool-7" })).toHaveFocus();
});

test("the whole card is the link, while its name stays the package's", async () => {
  const screen = await renderSection("hashicorp/terraform", Promise.resolve(registry));
  const section = screen.getByRole("region", { name: "More from hashicorp" });
  const link = section.getByRole("link", { name: "vault" });
  await expect.element(link).toBeVisible();
  link.element().closest("li")!.scrollIntoView({ block: "center" });
  const card = link.element().closest("li")!.getBoundingClientRect();

  // A point on the description, and the card's bottom-right corner, both land on the link.
  const description = section.getByText("Secrets management").element().getBoundingClientRect();
  for (const [x, y] of [
    [description.left + description.width / 2, description.top + description.height / 2],
    [card.right - 3, card.bottom - 3],
  ] as const) {
    const hit = document.elementFromPoint(x, y);
    expect(hit?.closest("a"), `${x},${y} hit ${hit?.outerHTML.slice(0, 80)}`).toBe(link.element());
  }
});

test("another owner's page starts collapsed again", async () => {
  const both = [
    ...many,
    ...many.map((p) => testPackage(p.name.replace("suzuki-shunsuke", "k1LoW"))),
  ];
  const complete = Promise.resolve(both);
  const screen = await renderSection("suzuki-shunsuke/tool-1", complete);
  await screen.getByRole("button", { name: /^Show all 8/ }).click();
  await expect.element(screen.getByRole("link", { name: "tool-9" })).toBeVisible();

  // The page keeps this component mounted across packages; a new owner must not inherit "all".
  await screen.rerender(
    <FakeRegistryProvider value={fakeRegistry({ complete })}>
      <Suspense fallback={<p>Waiting</p>}>
        <MoreFromOwner name="k1LoW/tool-1" />
        <p>Settled</p>
      </Suspense>
    </FakeRegistryProvider>,
  );
  const section = screen.getByRole("region", { name: "More from k1LoW" });
  await expect.element(section.getByRole("button", { name: /^Show all 8/ })).toBeVisible();
  expect(section.getByRole("link").elements()).toHaveLength(5);
});
