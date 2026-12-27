import { expect, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

const title = (page: import("@playwright/test").Page) =>
  page.getByRole("main").getByRole("heading", { level: 1 });

/** The badge beside the name: "Latest version" is visually hidden, the version shows. */
const latestVersion = (page: import("@playwright/test").Page) =>
  page.getByRole("main").getByText(/^Latest version \S/);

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

test.describe("the newest version's settings", () => {
  const matrixRows = async (page: import("@playwright/test").Page) => {
    const matrix = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "Windows" }) });
    const row = (arch: string) =>
      matrix.getByRole("row").filter({ has: page.getByRole("rowheader", { name: arch }) });
    return { amd64: row("amd64").getByRole("cell"), arm64: row("arm64").getByRole("cell") };
  };
  /** Each link's accessible name, in order. */
  const expectNames = async (links: import("@playwright/test").Locator, names: string[]) => {
    await expect(links).toHaveCount(names.length);
    for (const [i, name] of names.entries()) await expect(links.nth(i)).toHaveAccessibleName(name);
  };
  const section = (page: import("@playwright/test").Page, title: string) =>
    page.locator("section").filter({ has: page.getByRole("heading", { name: title }) });

  // NetApp/trident/tridentctl: no top-level supported_envs; its "true" override has
  // [darwin, linux/amd64].
  for (const source of ["registry", "own file"] as const) {
    test(`the matrix follows the newest version's supported_envs (${source})`, async ({
      page,
      registry,
    }) => {
      if (source === "own file") await registry.holdAfter(20_000);
      await page.goto("/packages/NetApp/trident/tridentctl");
      if (source === "registry") await waitForRegistry(page);
      await expect(title(page)).toHaveText("NetApp/trident/tridentctl");
      const rows = await matrixRows(page);
      await expect(rows.amd64).toHaveText(["supported", "supported", "not supported"]);
      await expect(rows.arm64).toHaveText(["supported", "not supported", "not supported"]);
      if (source === "own file") expect(registry.packageFileRequests).toHaveLength(1);
    });
  }

  test("commands and verification for BurntSushi/ripgrep", async ({ page }) => {
    await page.goto("/packages/BurntSushi/ripgrep");
    await expect(title(page)).toHaveText("BurntSushi/ripgrep");
    const facts = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "Repository" }) });
    await expect(facts.getByRole("columnheader")).toHaveText([
      "Repository",
      "Install type",
      "Commands",
    ]);
    await expect(facts.getByRole("cell").nth(2).getByRole("listitem")).toHaveText(["rg"]);
    await expect(page.getByRole("heading", { name: /^Commands/ })).toHaveCount(0);
    const badges = section(page, "Supply chain security").getByRole("button");
    await expectNames(badges, [
      "Checksum: configured",
      "Cosign: not configured",
      "SLSA provenance: not configured",
      "Artifact Attestations: configured",
      "Minisign: not configured",
    ]);
    // Each badge opens its popover, which links to aqua's docs; Escape closes it.
    await badges.nth(4).click();
    const minisign = page.getByRole("dialog", { name: "Minisign" });
    await expect(minisign).toContainText("Not configured for this package.");
    await expect(minisign.getByRole("link", { name: "aqua's docs on Minisign" })).toHaveAttribute(
      "href",
      "https://aquaproj.github.io/docs/reference/security/minisign/",
    );
    await page.keyboard.press("Escape");
    await expect(minisign).toBeHidden();
    await expect(badges.nth(4)).toBeFocused();
  });

  test("cosign is configured when the newest version signs with it (terraform-linters/tflint)", async ({
    page,
  }) => {
    await page.goto("/packages/terraform-linters/tflint");
    await expect(
      section(page, "Supply chain security").getByRole("button", { name: "Cosign: configured" }),
    ).toBeVisible();
  });

  test("a package without verification shows every method as not configured (sharkdp/bat)", async ({
    page,
  }) => {
    await page.goto("/packages/sharkdp/bat");
    const verification = section(page, "Supply chain security");
    await expectNames(verification.getByRole("button"), [
      "Checksum: not configured",
      "Cosign: not configured",
      "SLSA provenance: not configured",
      "Artifact Attestations: not configured",
      "Minisign: not configured",
    ]);
    await expect(verification).not.toContainText("No checksum");
  });

  // anthropics/claude-code: type http at the top level, github_release in its "true" override.
  for (const source of ["registry", "own file"] as const) {
    test(`the install type is the newest version's (${source})`, async ({ page, registry }) => {
      if (source === "own file") await registry.holdAfter(20_000);
      await page.goto("/packages/anthropics/claude-code");
      if (source === "registry") await waitForRegistry(page);
      await expect(title(page)).toHaveText("anthropics/claude-code");
      const facts = page
        .getByRole("table")
        .filter({ has: page.getByRole("columnheader", { name: "Install type" }) });
      await expect(facts.getByRole("cell").nth(1)).toHaveText("GitHub Release");
      await expect(latestVersion(page)).toHaveText("Latest version v2.1.357");
      if (source === "own file") expect(registry.packageFileRequests).toHaveLength(1);
    });
  }

  test("at 375px the stacked facts' labels stay out of the cells' names (BurntSushi/ripgrep)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/packages/BurntSushi/ripgrep");
    const facts = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "Install type" }) });
    // The labels are ::before content with empty alt text (content: attr(data-label) / "").
    await expect(facts.getByRole("cell")).toHaveCount(3);
    await expect(facts.getByRole("cell").nth(1)).toHaveAccessibleName("GitHub Release");
    await expect(facts.getByRole("cell").nth(2)).toHaveAccessibleName("rg");
  });

  test("the latest version comes from the package's pkg.yaml, one request per page", async ({
    page,
    registry,
  }) => {
    await page.goto("/packages/BurntSushi/ripgrep");
    await expect(title(page)).toHaveText("BurntSushi/ripgrep");
    await expect(latestVersion(page)).toHaveText("Latest version 16.0.0");
    expect(registry.pkgYamlRequests).toEqual([
      "/aquaproj/aqua-registry/main/pkgs/BurntSushi/ripgrep/pkg.yaml",
    ]);
  });

  test("without a pkg.yaml version there is no badge and the page is otherwise whole (sharkdp/bat)", async ({
    page,
    registry,
  }) => {
    const answered = page.waitForResponse(/\/pkgs\/sharkdp\/bat\/pkg\.yaml$/);
    await page.goto("/packages/sharkdp/bat");
    expect((await answered).status()).toBe(404);
    const facts = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "Install type" }) });
    await expect(facts.getByRole("cell").nth(1)).toHaveText("GitHub Release");
    await expect(latestVersion(page)).toHaveCount(0);
    expect(registry.pkgYamlRequests).toEqual([
      "/aquaproj/aqua-registry/main/pkgs/sharkdp/bat/pkg.yaml",
    ]);
    expect(registry.otherRequests).toEqual([]);
  });

  test("an alias URL asks for the canonical package's pkg.yaml", async ({ page, registry }) => {
    const answered = page.waitForResponse(/\/pkg\.yaml$/);
    await page.goto("/packages/aelsabbahy/goss/dcgoss");
    await expect(title(page)).toHaveText("goss-org/goss/dcgoss");
    await answered;
    expect(registry.pkgYamlRequests).toEqual([
      "/aquaproj/aqua-registry/main/pkgs/goss-org/goss/dcgoss/pkg.yaml",
    ]);
  });

  test("aliases are listed under the name (jqlang/jq)", async ({ page }) => {
    await page.goto("/packages/jqlang/jq");
    await expect(page.getByRole("main").getByText(/^Also known as/)).toHaveText(
      "Also known as stedolan/jq",
    );
  });
});

test.describe("more from the same owner", () => {
  const moreFrom = (page: import("@playwright/test").Page, owner: string) =>
    page.getByRole("main").getByRole("region", { name: `More from ${owner}` });

  test("lists the owner's other packages below the install command (hashicorp/terraform)", async ({
    page,
  }) => {
    await page.goto("/packages/hashicorp/terraform");
    const section = moreFrom(page, "hashicorp");
    await expect(section.getByRole("link")).toHaveText(["packer", "terraform-ls", "vault"]);
    // Last on the page, after "Add it to your project".
    const install = page.getByRole("heading", { name: "Add it to your project" });
    const [installBox, sectionBox] = [await install.boundingBox(), await section.boundingBox()];
    expect(sectionBox!.y).toBeGreaterThan(installBox!.y);

    // The whole card opens it: click its corner, away from the name.
    const card = section
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: "vault" }) });
    await card.scrollIntoViewIfNeeded();
    const box = (await card.boundingBox())!;
    await page.mouse.click(box.x + box.width - 6, box.y + box.height - 6);
    await expect(title(page)).toHaveText("hashicorp/vault");
    await expect(moreFrom(page, "hashicorp").getByRole("link")).toHaveText([
      "packer",
      "terraform",
      "terraform-ls",
    ]);
  });

  test("a package alone under its owner has no such section (BurntSushi/ripgrep)", async ({
    page,
  }) => {
    await page.goto("/packages/BurntSushi/ripgrep");
    await waitForRegistry(page);
    await expect(page.getByRole("heading", { name: "Add it to your project" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("heading", { name: /^More from/ })).toHaveCount(
      0,
    );
  });
});
