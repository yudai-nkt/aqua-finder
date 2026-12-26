import type { Page } from "@playwright/test";
import { expect, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

const historyPaths = (page: Page) =>
  page.evaluate(() => navigation.entries().map((e) => new URL(e.url ?? "").pathname));

test("Roll the dice lands on a detail page that offers another roll, and stays out of history", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await waitForRegistry(page);
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();

  const rollAgain = page.getByRole("banner").getByRole("link", { name: "Roll again" });
  await expect(rollAgain).toBeVisible();
  await expect(page).toHaveURL(/\/packages\/.+/);
  const firstPick = page.url();
  expect(await historyPaths(page)).toEqual(["/", new URL(firstPick).pathname]);

  await rollAgain.click();
  // /random is pushed, then replaced by the new pick once the registry is complete.
  await expect
    .poll(() => historyPaths(page))
    .toEqual(["/", new URL(firstPick).pathname, expect.stringMatching(/^\/packages\//)]);
  await expect(rollAgain).toBeVisible();

  // Back to the first pick: its history entry still remembers it came from Random.
  await page.goBack();
  await expect.poll(() => page.evaluate(() => navigation.currentEntry?.index)).toBe(1);
  await expect(page).toHaveURL(firstPick);
  await expect(rollAgain).toBeVisible();

  // The mark lives in history state, not the URL: a fresh tab of the same URL has none.
  const fresh = await context.newPage();
  await fresh.goto(firstPick);
  await expect(fresh.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  await expect(fresh.getByRole("banner").getByRole("link", { name: "Roll again" })).toHaveCount(0);
  await expect(
    fresh.getByRole("banner").getByRole("link", { name: "Roll the dice" }),
  ).toBeVisible();
});

test("Back and Forward across a Random pick keep its Roll again", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();
  const rollAgain = page.getByRole("banner").getByRole("link", { name: "Roll again" });
  await expect(rollAgain).toBeVisible();
  const pick = page.url();

  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);

  await page.goBack();
  await expect(page).toHaveURL(pick);
  await expect(rollAgain).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.goBack();
  await expect(page).toHaveURL(pick);
  await expect(rollAgain).toBeVisible();
});

test("reloading a Random pick keeps its Roll again", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();
  const rollAgain = page.getByRole("banner").getByRole("link", { name: "Roll again" });
  await expect(rollAgain).toBeVisible();
  const pick = page.url();

  // A full document reload: the history entry's state survives it.
  await page.reload();
  await expect(page).toHaveURL(pick);
  await expect(rollAgain).toBeVisible();

  // A same-document reload, intercepted by the router.
  await page.evaluate(() => navigation.reload().finished);
  await expect(page).toHaveURL(pick);
  await expect(rollAgain).toBeVisible();
});

test("a package page reached any other way offers no Roll again", async ({ page }) => {
  await page.goto("/packages/cli/cli");
  const title = page.getByRole("main").getByRole("heading", { level: 1 });
  await expect(title).toHaveText("cli/cli");
  await expect(page.getByRole("banner").getByRole("link", { name: "Roll again" })).toHaveCount(0);

  // Leaving a Random pick by a link (here Home, then a search result) does not carry the mark.
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Roll again" })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Aqua Finder" }).click();
  await searchBox(page).fill("tridentctl");
  await resultNames(page).filter({ hasText: "NetApp/trident/tridentctl" }).click();
  await expect(title).toHaveText("NetApp/trident/tridentctl");
  await expect(page.getByRole("banner").getByRole("link", { name: "Roll again" })).toHaveCount(0);
});

test("Random opened before the registry has loaded waits for it, then offers Roll again", async ({
  page,
  registry,
}) => {
  await registry.holdAfter(20_000);
  await page.goto("/random");
  await expect(page.getByRole("main").getByText("Picking a random package…")).toBeVisible();

  await registry.release(page);
  await expect(page).toHaveURL(/\/packages\/.+/);
  await expect(page.getByRole("banner").getByRole("link", { name: "Roll again" })).toBeVisible();
  // /random replaced itself: the pick is the only entry.
  expect(await historyPaths(page)).toEqual([new URL(page.url()).pathname]);
});

/**
 * Runs `go` in the page as soon as the Random pick's heading is in the DOM: in the same task as
 * React's commit, so before the page's passive effects run.
 */
async function onPickHeading(page: Page, go: "to cli/cli" | "back") {
  await page.evaluate((go) => {
    const observer = new MutationObserver(() => {
      if (!location.pathname.startsWith("/packages/")) return;
      if (!document.querySelector("main h1")) return;
      observer.disconnect();
      if (go === "back") void navigation.back();
      else void navigation.navigate("/packages/cli/cli");
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }, go);
}

test("leaving a Random pick before it settles does not mark the next page", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await onPickHeading(page, "to cli/cli");
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();

  await expect(page).toHaveURL(/\/packages\/cli\/cli$/);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText("cli/cli");
  await expect(page.getByRole("banner").getByRole("link", { name: "Roll again" })).toHaveCount(0);
});

test("going Back from a Random pick before it settles keeps Home's query", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await searchBox(page).fill("ripgrep");
  await onPickHeading(page, "back");
  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(searchBox(page)).toHaveValue("ripgrep");
});

test("each Random arrival writes its mark to history exactly once", async ({ page }) => {
  // State-only entry updates (updateCurrentEntry, i.e. setStateSync) have no navigation type.
  await page.addInitScript(() => {
    const g = globalThis as typeof globalThis & { __stateWrites: number };
    g.__stateWrites = 0;
    navigation.addEventListener("currententrychange", (e) => {
      if (e.navigationType === null) g.__stateWrites++;
    });
  });
  const stateWrites = async () => {
    // Let any follow-up render and effect run before counting.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 100))),
    );
    return page.evaluate(
      () => (globalThis as typeof globalThis & { __stateWrites: number }).__stateWrites,
    );
  };
  await page.goto("/");
  await waitForRegistry(page);
  const rollAgain = page.getByRole("banner").getByRole("link", { name: "Roll again" });

  await page.getByRole("banner").getByRole("link", { name: "Roll the dice" }).click();
  await expect(rollAgain).toBeVisible();
  expect(await stateWrites()).toBe(1);

  await rollAgain.click();
  await expect.poll(() => page.evaluate(() => navigation.entries().length)).toBe(3);
  await expect(rollAgain).toBeVisible();
  expect(await stateWrites()).toBe(2);
});
