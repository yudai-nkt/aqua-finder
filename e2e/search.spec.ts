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

test.describe("match highlighting", () => {
  test("marks the matched part of the name and description, keeping the link's name", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForRegistry(page);
    await searchBox(page).fill("ripgrep");
    const first = page.getByRole("main").getByRole("listitem").first();
    const link = first.getByRole("link", { name: "BurntSushi/ripgrep", exact: true });
    await expect(link).toBeVisible();
    await expect(link.locator("mark")).toHaveText(["ripgrep"]);
    // The description starts with "ripgrep recursively searches …".
    await expect(first.locator("mark")).toHaveText(["ripgrep", "ripgrep"]);
  });

  test("a negated term does not stop the positive term from being marked", async ({ page }) => {
    await page.goto("/");
    await waitForRegistry(page);
    await searchBox(page).fill("ripgrep -foo");
    const link = page
      .getByRole("main")
      .getByRole("link", { name: "BurntSushi/ripgrep", exact: true });
    await expect(link.locator("mark")).toHaveText(["ripgrep"]);
  });

  test("a result matched only by its command gets no mark in its name", async ({ page }) => {
    await page.goto("/");
    await waitForRegistry(page);
    await searchBox(page).fill("gh");
    // cli/cli ranks first through its "gh" command, which the row does not show.
    const link = resultNames(page).first();
    await expect(link).toHaveText("cli/cli");
    await expect(link.locator("mark")).toHaveCount(0);
    // Other rows do match visibly, so marks are rendered at all for this query.
    await expect(page.getByRole("main").locator("mark").first()).toBeVisible();
  });
});

test("a result shows the commands it installs and opens its package from anywhere in the row", async ({
  page,
}) => {
  await page.goto("/");
  await waitForRegistry(page);
  await searchBox(page).fill("gh");
  await expect(resultNames(page).first()).toHaveText("cli/cli");
  const row = page.getByRole("main").getByRole("listitem").first();
  // Found through its command alone, the row now shows why: cli/cli installs gh.
  await expect(row.locator("code")).toHaveText("gh");
  await expect(row.locator("code mark")).toHaveText("gh");
  await expect(row.getByRole("button")).toHaveCount(0);
  // The name stays the link's only text, so the row is not one long link name.
  await expect(row.getByRole("link")).toHaveAccessibleName("cli/cli");

  // A click on the description lands on the link stretched over the row. Playwright's click
  // would wait for the description itself to receive it, so click its spot with the mouse.
  const description = await row.getByText("GitHub’s official command line tool").boundingBox();
  await page.mouse.click(description!.x + 10, description!.y + description!.height / 2);
  await expect(page).toHaveURL("/packages/cli/cli");
});
