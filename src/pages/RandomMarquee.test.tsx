import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import type { Package } from "../registry/types.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { RandomMarquee } from "./RandomMarquee.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

afterEach(() => {
  vi.restoreAllMocks();
});

const registry = Array.from({ length: 30 }, (_, i) =>
  testPackage(`owner-${i + 1}/tool-${i + 1}`, { description: `Tool number ${i + 1}` }),
);

async function renderMarquee(complete: Promise<readonly Package[]>) {
  await page.viewport(1024, 800);
  return render(
    <FakeRegistryProvider value={fakeRegistry({ complete })}>
      <button type="button">Before</button>
      <RandomMarquee />
      <button type="button">After</button>
    </FakeRegistryProvider>,
  );
}

/** The moving row: the cards' list, or the placeholders' row while loading. */
const track = () =>
  (document.querySelector("section ul") ?? document.querySelector("section div[aria-hidden]"))!;
const animation = (el: Element) => {
  const [anim] = el.getAnimations();
  expect(anim, "a running CSS animation").toBeDefined();
  return anim!;
};
/** How far `el` has moved left after `ms` of its animation. */
function shiftAfter(el: Element, ms: number): number {
  const anim = animation(el);
  anim.pause();
  anim.currentTime = 0;
  const start = el.getBoundingClientRect().left;
  anim.currentTime = ms;
  return start - el.getBoundingClientRect().left;
}
const cardPitch = (cards: Element[]) =>
  cards[1]!.getBoundingClientRect().left - cards[0]!.getBoundingClientRect().left;

test("while the registry loads, placeholder cards move at the marquee's speed", async () => {
  const screen = await renderMarquee(new Promise(() => {}));
  const region = screen.getByRole("region", { name: "Random picks" });
  await expect.element(region).toBeVisible();
  await expect.element(screen.getByRole("status")).toHaveTextContent("Loading random picks…");
  expect(region.getByRole("link").elements()).toHaveLength(0);
  // One card's place per six seconds, looping on identical cards.
  const skeleton = track();
  const cards = [...skeleton.children];
  expect(animation(skeleton).effect!.getComputedTiming().duration).toBe(6000);
  expect(shiftAfter(skeleton, 3000)).toBeCloseTo(cardPitch(cards) / 2, 0);
});

test("lists every package once, shuffled, each card linking to its page", async () => {
  // rand 0 moves the first package to the end (see shuffle).
  vi.spyOn(Math, "random").mockReturnValue(0);
  const screen = await renderMarquee(Promise.resolve(registry));
  const region = screen.getByRole("region", { name: "Random picks" });
  await expect.element(region.getByRole("link", { name: "owner-1/tool-1" })).toBeInTheDocument();
  const hrefs = (region.getByRole("link").elements() as HTMLAnchorElement[]).map((a) =>
    a.getAttribute("href"),
  );
  expect(hrefs).toEqual([...registry.slice(1), registry[0]!].map((p) => `/packages/${p.name}`));
  await expect.element(region.getByText("Tool number 2", { exact: true })).toBeVisible();
});

test("the cards move one card's place per six seconds, however many there are", async () => {
  const screen = await renderMarquee(Promise.resolve(registry));
  await expect.element(screen.getByRole("link").first()).toBeInTheDocument();
  const list = track();
  expect(animation(list).effect!.getComputedTiming().duration).toBe(30 * 6000);
  expect(shiftAfter(list, 6000)).toBeCloseTo(cardPitch([...list.children]), 0);
});

test("Pause stops the cards and becomes Play, keeping its width and its icon's place", async () => {
  const screen = await renderMarquee(Promise.resolve(registry));
  await expect.element(screen.getByRole("link").first()).toBeInTheDocument();
  const pause = screen.getByRole("button", { name: "Pause", exact: true });
  const button = pause.element();
  const box = () => {
    const b = button.getBoundingClientRect();
    return {
      width: b.width,
      icon: button.querySelector("svg")!.getBoundingClientRect().left - b.left,
    };
  };
  const before = box();
  expect(animation(track()).playState).toBe("running");

  await pause.click();
  const play = screen.getByRole("button", { name: "Play", exact: true });
  await expect.element(play).toBeVisible();
  expect(animation(track()).playState).toBe("paused");
  expect(box()).toEqual(before);

  await play.click();
  await expect.element(screen.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  // Its own focus would pause the cards; move it away to see them run again.
  (document.activeElement as HTMLElement).blur();
  await vi.waitFor(() => expect(animation(track()).playState).toBe("running"));
});

test("the marquee is one Tab stop, and the arrow keys move between cards", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999); // registry order
  const screen = await renderMarquee(Promise.resolve(registry));
  const region = screen.getByRole("region", { name: "Random picks" });
  await expect.element(region.getByRole("link").first()).toBeInTheDocument();
  const tabStops = () =>
    (region.getByRole("link").elements() as HTMLAnchorElement[]).filter((a) => a.tabIndex === 0);

  screen.getByRole("button", { name: "Before" }).element().focus();
  await userEvent.tab(); // Pause
  await userEvent.tab();
  await expect.element(region.getByRole("link", { name: "owner-1/tool-1" })).toHaveFocus();
  await userEvent.tab();
  await expect.element(screen.getByRole("button", { name: "After" })).toHaveFocus();

  await userEvent.tab({ shift: true });
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  await expect.element(region.getByRole("link", { name: "owner-3/tool-3" })).toHaveFocus();
  expect(tabStops().map((a) => a.textContent)).toEqual(["owner-3/tool-3"]);
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(region.getByRole("link", { name: "owner-2/tool-2" })).toHaveFocus();
  await userEvent.keyboard("{Home}{ArrowLeft}");
  await expect.element(region.getByRole("link", { name: "owner-1/tool-1" })).toHaveFocus();

  // Coming back with Tab lands on the card left last.
  await userEvent.keyboard("{End}");
  const last = region.getByRole("link", { name: "owner-30/tool-30" });
  await expect.element(last).toHaveFocus();
  await userEvent.tab();
  await userEvent.tab({ shift: true });
  await expect.element(last).toHaveFocus();
});

test("a focused card stops the cards and is scrolled into view", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
  const screen = await renderMarquee(Promise.resolve(registry));
  const region = screen.getByRole("region", { name: "Random picks" });
  const first = region.getByRole("link", { name: "owner-1/tool-1" });
  await expect.element(first).toBeInTheDocument();
  first.element().focus();
  expect(animation(track()).playState).toBe("paused");

  await userEvent.keyboard("{End}");
  const card = region.getByRole("link", { name: "owner-30/tool-30" }).element().closest("li")!;
  const viewport = card.closest("ul")!.parentElement!.getBoundingClientRect();
  const box = card.getBoundingClientRect();
  expect(box.left).toBeGreaterThanOrEqual(viewport.left);
  expect(box.right).toBeLessThanOrEqual(viewport.right);
});

test("hovering the cards stops them", async () => {
  const screen = await renderMarquee(Promise.resolve(registry));
  const link = screen.getByRole("link").first();
  await expect.element(link).toBeInTheDocument();
  await userEvent.hover(track().parentElement!);
  expect(animation(track()).playState).toBe("paused");
});
