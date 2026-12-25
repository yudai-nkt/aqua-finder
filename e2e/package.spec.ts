import { expect, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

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

test.describe("the package's own file", () => {
  const footer = (page: import("@playwright/test").Page) => page.getByRole("contentinfo");
  const errorBox = (page: import("@playwright/test").Page) =>
    page.getByText("Couldn't load the registry.");

  test("a direct load renders from it before the registry has finished", async ({
    page,
    registry,
  }) => {
    // NetApp/trident/tridentctl sits far past the first 20 kB of the fixture.
    await registry.holdAfter(20_000);
    await page.goto("/packages/NetApp/trident/tridentctl");
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
    await expect(page.getByText("Storage orchestrator for containers")).toBeVisible();
    await expect(footer(page)).toContainText(/Loading… [\d,]+ packages/);
    expect(registry.packageFileRequests).toEqual([
      "/aquaproj/aqua-registry/main/pkgs/NetApp/trident/tridentctl/registry.yaml",
    ]);

    await registry.release(page);
    await waitForRegistry(page);
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
    expect(registry.packageFileRequests).toHaveLength(1);
  });

  test("a 404 for an alias waits for the registry, then shows the canonical package", async ({
    page,
    registry,
  }) => {
    await registry.holdAfter(20_000);
    await page.goto("/packages/aelsabbahy/goss/dcgoss");
    await expect.poll(() => registry.packageFileRequests).toHaveLength(1);
    const main = page.getByRole("main");
    await expect(main.getByText("Loading…", { exact: true })).toBeVisible();
    await expect(main.getByText("is not in aqua-registry")).toHaveCount(0);

    await registry.release(page);
    await expect(title(page)).toHaveText("goss-org/goss/dcgoss");
  });

  test("a 404 for an unknown name reports it missing only after the registry", async ({
    page,
    registry,
  }) => {
    await registry.holdAfter(20_000);
    await page.goto("/packages/example/no-such-package");
    await expect.poll(() => registry.packageFileRequests).toHaveLength(1);
    const main = page.getByRole("main");
    await expect(main.getByText("Loading…", { exact: true })).toBeVisible();
    await expect(main.getByText("is not in aqua-registry")).toHaveCount(0);

    await registry.release(page);
    await expect(main.getByRole("status")).toContainText(
      "example/no-such-package is not in aqua-registry.",
    );
  });

  test("a network failure falls back to the registry without an error box", async ({
    page,
    registry,
  }) => {
    registry.packageFiles = "network-error";
    await registry.holdAfter(20_000);
    await page.goto("/packages/NetApp/trident/tridentctl");
    await expect.poll(() => registry.packageFileRequests).toHaveLength(1);
    await expect(page.getByRole("main").getByText("Loading…", { exact: true })).toBeVisible();

    await registry.release(page);
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
    await expect(errorBox(page)).toHaveCount(0);
  });

  test("is not requested when a search result opens the page", async ({ page, registry }) => {
    await page.goto("/");
    await waitForRegistry(page);
    await searchBox(page).fill("tridentctl");
    await resultNames(page).filter({ hasText: "NetApp/trident/tridentctl" }).click();
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
    expect(registry.packageFileRequests).toEqual([]);
  });

  test("a name that climbs out of pkgs/ is never requested and waits for the registry", async ({
    page,
    registry,
  }) => {
    await registry.holdAfter(20_000);
    // Decoded, this is ../../../../evil/repo/main/x: escaped naively it would leave pkgs/ and fetch
    // https://raw.githubusercontent.com/evil/repo/main/x/registry.yaml.
    await page.goto("/packages/..%2F..%2F..%2F..%2Fevil/repo/main/x");
    const main = page.getByRole("main");
    await expect(main.getByText("Loading…", { exact: true })).toBeVisible();

    await registry.release(page);
    await expect(main.getByRole("status")).toContainText("is not in aqua-registry.");
    expect(registry.packageFileRequests).toEqual([]);
    expect(registry.otherRequests).toEqual([]);
  });

  test("the page stays mounted when the registry catches up", async ({ page, registry }) => {
    await registry.holdAfter(20_000);
    await page.goto("/packages/NetApp/trident/tridentctl");
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
    await title(page).evaluate((h1) => h1.setAttribute("data-e2e-marker", "from-own-file"));
    const detail = page.getByRole("checkbox", { name: /Include description and link/ });
    await detail.focus();

    await registry.release(page);
    await waitForRegistry(page);
    await expect(title(page)).toHaveAttribute("data-e2e-marker", "from-own-file");
    await expect(detail).toBeFocused();
  });

  test("the registry wins while the package's own file is still pending", async ({
    page,
    registry,
  }) => {
    registry.packageFiles = "pending";
    await registry.holdAfter(20_000);
    await page.goto("/packages/NetApp/trident/tridentctl");
    await expect.poll(() => registry.packageFileRequests).toHaveLength(1);
    await expect(page.getByRole("main").getByText("Loading…", { exact: true })).toBeVisible();

    await registry.release(page);
    await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
  });
});
