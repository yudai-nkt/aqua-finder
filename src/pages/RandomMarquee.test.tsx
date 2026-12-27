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
  expect(animation(track()).playState).toBe("running");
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

/** Whether `card` lies wholly inside the viewport, clear of its faded edges (scroll-padding). */
function inClearView(card: Element): boolean {
  const viewport = card.closest("ul")!.parentElement!;
  const v = viewport.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(viewport).scrollPaddingLeft);
  const c = card.getBoundingClientRect();
  return c.left >= v.left + pad - 0.5 && c.right <= v.right - pad + 0.5;
}
const cardOf = (link: { element(): Element }) => link.element().closest("li")!;

test("a focused card stops the cards and is moved clear of the edges", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
  const screen = await renderMarquee(Promise.resolve(registry));
  const region = screen.getByRole("region", { name: "Random picks" });
  const first = region.getByRole("link", { name: "owner-1/tool-1" });
  await expect.element(first).toBeInTheDocument();
  first.element().focus();
  expect(animation(track()).playState).toBe("paused");

  for (const key of ["{ArrowRight}", "{ArrowRight}", "{ArrowRight}", "{ArrowRight}", "{End}"]) {
    await userEvent.keyboard(key);
    const card = document.activeElement!.closest("li")!;
    expect(inClearView(card), `${document.activeElement?.textContent} in clear view`).toBe(true);
  }
});

test.each([
  // [time into the animation, the card Tab should land on]
  { ms: 500, name: "owner-1/tool-1" }, // a few pixels past the edge: still the first card
  { ms: 10 * 6000 + 1000, name: "owner-11/tool-11" }, // a sixth of the 11th card past the edge
  { ms: 10 * 6000 + 4000, name: "owner-12/tool-12" }, // two thirds of it past: the next card
])(
  "after the row has moved ($ms ms), Tab lands on the card nearest the left edge, moved clear",
  async ({ ms, name }) => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const screen = await renderMarquee(Promise.resolve(registry));
    const region = screen.getByRole("region", { name: "Random picks" });
    await expect.element(region.getByRole("link").first()).toBeInTheDocument();
    animation(track()).currentTime = ms;

    screen.getByRole("button", { name: "Pause", exact: true }).element().focus();
    await userEvent.tab();
    const focused = document.activeElement!;
    expect(focused.textContent).toBe(name);
    expect(inClearView(focused.closest("li")!)).toBe(true);
  },
);

test("after the row has moved, Home brings the first card back", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
  const screen = await renderMarquee(Promise.resolve(registry));
  const region = screen.getByRole("region", { name: "Random picks" });
  await expect.element(region.getByRole("link").first()).toBeInTheDocument();
  // Ten cards' time in: the first cards have left the viewport on the left.
  animation(track()).currentTime = 10 * 6000 + 1000;
  expect(inClearView(cardOf(region.getByRole("link", { name: "owner-1/tool-1" })))).toBe(false);

  screen.getByRole("button", { name: "Pause", exact: true }).element().focus();
  await userEvent.tab();
  await userEvent.keyboard("{Home}");
  const firstCard = region.getByRole("link", { name: "owner-1/tool-1" });
  await expect.element(firstCard).toHaveFocus();
  expect(inClearView(cardOf(firstCard))).toBe(true);
});

test("arrow keys with a modifier are left to the browser", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
  const screen = await renderMarquee(Promise.resolve(registry));
  const first = screen.getByRole("link", { name: "owner-1/tool-1" });
  await expect.element(first).toBeInTheDocument();
  first.element().focus();
  for (const mod of ["altKey", "ctrlKey", "metaKey"] as const) {
    const event = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
      [mod]: true,
    });
    first.element().dispatchEvent(event);
    expect(event.defaultPrevented, mod).toBe(false);
    await expect.element(first).toHaveFocus();
  }
});

test("Pause stops the placeholders too", async () => {
  const screen = await renderMarquee(new Promise(() => {}));
  await expect.element(screen.getByRole("status")).toBeInTheDocument();
  expect(animation(track()).playState).toBe("running");
  await screen.getByRole("button", { name: "Pause", exact: true }).click();
  await expect.element(screen.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  expect(animation(track()).playState).toBe("paused");
});

test("the row keeps one height as cards of different lengths pass", async () => {
  const mixed = registry.map((p, i) =>
    i % 3 === 0
      ? testPackage(`kubernetes-sigs/a-very-long-package-name-${i}/that-wraps`, {
          description: "A long description ".repeat(10),
        })
      : i % 3 === 1
        ? testPackage(`o/t${i}`)
        : p,
  );
  const screen = await renderMarquee(Promise.resolve(mixed));
  await expect.element(screen.getByRole("link").first()).toBeInTheDocument();
  const list = track();
  const anim = animation(list);
  const heights = new Set<number>();
  for (let t = 0; t <= 30 * 6000; t += 3000) {
    anim.currentTime = t;
    await new Promise(requestAnimationFrame);
    heights.add(Math.round(list.getBoundingClientRect().height));
  }
  expect([...heights]).toHaveLength(1);
});

test("hovering the cards stops them", async () => {
  const screen = await renderMarquee(Promise.resolve(registry));
  const link = screen.getByRole("link").first();
  await expect.element(link).toBeInTheDocument();
  await userEvent.hover(track().parentElement!);
  expect(animation(track()).playState).toBe("paused");
});

test("the whole card is its link, corners and description included", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
  const screen = await renderMarquee(Promise.resolve(registry));
  const link = screen.getByRole("link", { name: "owner-2/tool-2" });
  await expect.element(link).toBeInTheDocument();
  animation(track()).pause();
  const card = link.element().closest("li")!;
  card.scrollIntoView({ block: "center" });
  const c = card.getBoundingClientRect();
  const d = screen.getByText("Tool number 2", { exact: true }).element().getBoundingClientRect();
  for (const [x, y] of [
    [d.left + d.width / 2, d.top + d.height / 2],
    [c.right - 3, c.bottom - 3],
    [c.left + 3, c.top + 3],
  ] as const) {
    const hit = document.elementFromPoint(x, y);
    expect(hit?.closest("a"), `${x},${y} hit ${hit?.outerHTML.slice(0, 80)}`).toBe(link.element());
  }
});
