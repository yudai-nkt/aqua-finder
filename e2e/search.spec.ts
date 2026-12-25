import {
  expect,
  FIXTURE_PACKAGE_COUNT,
  resultNames,
  searchBox,
  test,
  waitForRegistry,
} from "./support.ts";

test.describe("search ranking", () => {
  for (const [query, first] of [
    ["ripgrep", "BurntSushi/ripgrep"],
    ["gh", "cli/cli"],
    ["rg", "BurntSushi/ripgrep"],
  ] as const) {
    test(`"${query}" ranks ${first} first`, async ({ page }) => {
      await page.goto("/");
      await waitForRegistry(page);
      await searchBox(page).fill(query);
      await expect(resultNames(page).first()).toHaveText(first);
      // The fixture lists look-alikes before the target, so this is ranking, not file order.
      expect(await resultNames(page).count()).toBeGreaterThan(1);
    });
  }
});

test("a query with no match says so only once the registry has loaded", async ({
  page,
  registry,
}) => {
  await registry.holdAfter(20_000);
  await page.goto("/");
  await searchBox(page).fill("qqzzxxjjvv");
  const status = page.getByRole("main").getByRole("status");
  await expect(status).toContainText(/^Not found yet\. Still loading \([\d,]+ packages so far\)…/);
  await expect(status).not.toContainText("Not in aqua-registry.");

  await registry.release(page);
  await expect(status).toContainText("Not in aqua-registry.");
  await expect(status).toContainText(`Checked all ${FIXTURE_PACKAGE_COUNT} packages.`);
  await expect(
    status.getByRole("link", { name: "Learn how to add a package to aqua-registry" }),
  ).toHaveAttribute("href", "https://aquaproj.github.io/docs/products/aqua-registry/contributing/");
});
