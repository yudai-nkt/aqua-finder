import {
  expect,
  FIXTURE_PACKAGE_COUNT,
  resultNames,
  searchBox,
  test,
  waitForRegistry,
} from "./support.ts";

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

test("Home and package pages have the teardrop pattern, full-bleed between header and footer; Privacy stays plain", async ({
  page,
}) => {
  const look = async () => {
    await page.locator("main").waitFor();
    return page.evaluate(() => {
      const main = document.querySelector("main")!;
      const backdrop = main.parentElement!;
      const footer = document.querySelector("footer")!;
      return {
        pattern: getComputedStyle(backdrop).backgroundImage,
        backdropWidth: backdrop.getBoundingClientRect().width,
        footer: getComputedStyle(footer).backgroundColor,
        footerImage: getComputedStyle(footer).backgroundImage,
      };
    });
  };
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const home = await look();
  expect(home.pattern).toMatch(/^url\(/);
  expect(home.backdropWidth).toBe(1280);
  // The footer covers the pattern in white, like the header.
  expect(home.footer).toBe("rgb(255, 255, 255)");
  expect(home.footerImage).toBe("none");

  await page.goto("/packages/BurntSushi/ripgrep");
  await page.getByRole("heading", { level: 1, name: "BurntSushi/ripgrep" }).waitFor();
  expect((await look()).pattern).toBe(home.pattern);

  // Running text reads better on a plain ground.
  await page.goto("/privacy");
  expect((await look()).pattern).toBe("none");
});

test("Home asks the question in its hero, with the package count beside it instead of in the footer", async ({
  page,
  registry,
}) => {
  await registry.holdAfter(20_000);
  await page.goto("/");
  const main = page.getByRole("main");
  const footer = page.getByRole("contentinfo");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Is it in aqua?");
  await expect(
    page.getByRole("searchbox", {
      name: "Search for your favorite CLI tools and manage them with aqua, mise, or pnpm.",
    }),
  ).toBeFocused();
  // The count alone shows the progress: it stays short of the total while the registry is held.
  const count = main.getByText(/^[\d,]+ packages$/);
  await expect(count).toBeVisible();
  await expect(count).not.toHaveText(`${FIXTURE_PACKAGE_COUNT} packages`);
  await expect(main.getByText(/Loading… [\d,]+ packages/)).toHaveCount(0);
  await expect(footer).not.toContainText("packages");

  await registry.release(page);
  await expect(main.getByText(`${FIXTURE_PACKAGE_COUNT} packages`, { exact: true })).toBeVisible();
  await expect(footer.getByRole("link", { name: "MIT License" })).toBeVisible();
  await expect(footer).not.toContainText("packages");
});

test("pages other than Home show no package count, while loading or after", async ({
  page,
  registry,
}) => {
  await registry.holdAfter(20_000);
  await page.goto("/packages/BurntSushi/ripgrep");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("BurntSushi/ripgrep");
  await expect(page.locator("body")).not.toContainText("packages");

  await registry.release(page);
  await waitForRegistry(page);
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "MIT License" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("packages");
});
