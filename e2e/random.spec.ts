import type { Page } from "@playwright/test";
import { expect, test, waitForRegistry } from "./support.ts";

const historyPaths = (page: Page) =>
  page.evaluate(() => navigation.entries().map((e) => new URL(e.url ?? "").pathname));

test("Random lands on a detail page that offers another pull, and stays out of history", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await waitForRegistry(page);
  await page.getByRole("banner").getByRole("link", { name: "Random" }).click();

  const pullAgain = page.getByRole("link", { name: "Pull again" });
  await expect(pullAgain).toBeVisible();
  await expect(page).toHaveURL(/\/packages\/.+/);
  const firstPick = page.url();
  expect(await historyPaths(page)).toEqual(["/", new URL(firstPick).pathname]);

  await pullAgain.click();
  // /random is pushed, then replaced by the new pick once the registry is complete.
  await expect
    .poll(() => historyPaths(page))
    .toEqual(["/", new URL(firstPick).pathname, expect.stringMatching(/^\/packages\//)]);
  await expect(pullAgain).toBeVisible();

  // Back to the first pick: its history entry still remembers it came from Random.
  await page.goBack();
  await expect.poll(() => page.evaluate(() => navigation.currentEntry?.index)).toBe(1);
  await expect(page).toHaveURL(firstPick);
  await expect(pullAgain).toBeVisible();

  // The mark lives in history state, not the URL: a fresh tab of the same URL has none.
  const fresh = await context.newPage();
  await fresh.goto(firstPick);
  await expect(fresh.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  await expect(fresh.getByRole("link", { name: "Pull again" })).toHaveCount(0);
});
