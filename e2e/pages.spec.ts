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

test("the footer's Privacy link carries a decorative shield-lock icon", async ({ page }) => {
  await page.goto("/");
  const privacy = page
    .getByRole("navigation", { name: "Site" })
    .getByRole("link", { name: "Privacy", exact: true });
  await expect(privacy).toHaveAttribute("href", "/privacy");
  const icon = privacy.locator("svg.tabler-icon-shield-lock");
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute("aria-hidden", "true");
});
