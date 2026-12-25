import { expect, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

test("a failed registry load offers Retry, and Retry recovers", async ({ page, registry }) => {
  registry.failing = true;
  await page.goto("/");
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Couldn't load the registry.");
  await expect(alert).toContainText("raw.githubusercontent.com answered HTTP 503.");

  registry.failing = false;
  await alert.getByRole("button", { name: "Retry" }).click();
  await waitForRegistry(page);
  await expect(alert).toHaveCount(0);
  await searchBox(page).fill("ripgrep");
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");
});

test("/privacy renders its six sections", async ({ page }) => {
  await page.goto("/privacy");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Who runs this site",
    "Analytics",
    "What is not collected",
    "Stored on your device",
    "Third parties your browser contacts",
    "Changes",
  ]);
});

test("an unknown path says Page not found", async ({ page }) => {
  await page.goto("/no/such/page");
  await expect(page.getByRole("main").getByRole("status")).toContainText("Page not found.");
});

// Link previews read the served HTML without running scripts. `request` fetches the raw response
// with no browser, so this checks the page as it is before any JavaScript runs.
test("every route serves the description and Open Graph tags in its HTML, before any script runs", async ({
  request,
}) => {
  for (const path of ["/", "/privacy", "/packages/BurntSushi/ripgrep"]) {
    const html = await (await request.get(path, { headers: { Accept: "text/html" } })).text();
    const description = "Search and discover the CLI tools in aqua-registry.";
    expect(html, path).toContain(`<meta name="description" content="${description}"/>`);
    expect(html, path).toContain(`<meta property="og:description" content="${description}"/>`);
    expect(html, path).toContain(`<meta property="og:title" content="Aqua Finder"/>`);
    expect(html, path).toContain(`<meta property="og:site_name" content="Aqua Finder"/>`);
    expect(html, path).toContain(`<meta property="og:type" content="website"/>`);
  }
});
