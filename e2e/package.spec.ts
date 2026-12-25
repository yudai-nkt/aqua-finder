import { expect, test } from "./support.ts";

const title = (page: import("@playwright/test").Page) =>
  page.getByRole("main").getByRole("heading", { level: 1 });

test("a three-segment name opens its detail page", async ({ page }) => {
  await page.goto("/packages/NetApp/trident/tridentctl");
  await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
});

test("a trailing slash opens the same detail page", async ({ page }) => {
  await page.goto("/packages/cli/cli/");
  await expect(title(page)).toHaveText("cli/cli");
});

test("an alias URL shows the canonical package", async ({ page }) => {
  await page.goto("/packages/aelsabbahy/goss/dcgoss");
  await expect(title(page)).toHaveText("goss-org/goss/dcgoss");
});

test("an unknown package is reported missing only after the registry has loaded", async ({
  page,
  registry,
}) => {
  await registry.holdAfter(20_000);
  await page.goto("/packages/example/no-such-package");
  const main = page.getByRole("main");
  await expect(main.getByText("Loading…", { exact: true })).toBeVisible();
  await expect(main.getByText("is not in aqua-registry")).toHaveCount(0);

  await registry.release(page);
  await expect(main.getByRole("status")).toContainText(
    "example/no-such-package is not in aqua-registry.",
  );
  await expect(main.getByRole("link", { name: "Search for similar packages" })).toHaveAttribute(
    "href",
    "/?q=no-such-package",
  );
});

test("the supported-environments matrix follows supported_envs", async ({ page }) => {
  // Azure/aztfexport: supported_envs [darwin, linux, amd64].
  await page.goto("/packages/Azure/aztfexport");
  await expect(title(page)).toHaveText("Azure/aztfexport");
  const matrix = page
    .getByRole("table")
    .filter({ has: page.getByRole("columnheader", { name: "Windows" }) });
  await expect(matrix.getByRole("columnheader")).toHaveText([
    "Architecture",
    "macOS",
    "Linux",
    "Windows",
  ]);
  const row = (arch: string) =>
    matrix.getByRole("row").filter({ has: page.getByRole("rowheader", { name: arch }) });
  await expect(row("amd64").getByRole("cell")).toHaveText(["supported", "supported", "supported"]);
  await expect(row("arm64").getByRole("cell")).toHaveText([
    "supported",
    "supported",
    "not supported",
  ]);
});
