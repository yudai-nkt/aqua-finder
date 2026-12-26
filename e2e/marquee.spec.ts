import { expect, FIXTURE_PACKAGE_COUNT, searchBox, test, waitForRegistry } from "./support.ts";

const picks = (page: import("@playwright/test").Page) =>
  page.getByRole("region", { name: "Random picks" });

test("Home shows every package as random picks until something is typed", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await expect(picks(page).getByRole("link")).toHaveCount(FIXTURE_PACKAGE_COUNT);

  await searchBox(page).fill("ripgrep");
  await expect(picks(page)).toHaveCount(0);
  await searchBox(page).fill("");
  await expect(picks(page).getByRole("link")).toHaveCount(FIXTURE_PACKAGE_COUNT);
});

test("a search from a link shows its results, not the picks", async ({ page }) => {
  await page.goto("/?q=ripgrep");
  await waitForRegistry(page);
  await expect(page.getByRole("link", { name: "BurntSushi/ripgrep" }).first()).toBeVisible();
  await expect(picks(page)).toHaveCount(0);
});

test("a card opens its package's page", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  const link = picks(page).getByRole("link").first();
  const name = await link.textContent();
  await link.focus(); // Stops the row, and scrolls the card into view.
  await link.press("Enter");
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(name!);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the cards don't move by themselves, and scroll by hand", async ({ page }) => {
    await page.goto("/");
    await waitForRegistry(page);
    const list = picks(page).getByRole("list");
    await expect(list.getByRole("listitem")).toHaveCount(FIXTURE_PACKAGE_COUNT);
    expect(await list.evaluate((ul) => ul.getAnimations().length)).toBe(0);
    const scroller = await list.evaluate((ul) => {
      const viewport = ul.parentElement!;
      return {
        scrollable: viewport.scrollWidth > viewport.clientWidth,
        snap: getComputedStyle(viewport).scrollSnapType,
      };
    });
    expect(scroller).toEqual({ scrollable: true, snap: "x mandatory" });
  });
});
