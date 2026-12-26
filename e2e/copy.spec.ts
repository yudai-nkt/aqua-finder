import { expect, readClipboard, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("the copy button copies the command and says Copied without changing width", async ({
  page,
}) => {
  await page.goto("/");
  await waitForRegistry(page);
  await searchBox(page).fill("ripgrep");
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");

  const button = page.getByRole("button", {
    name: "Copy aqua generate command for BurntSushi/ripgrep",
  });
  const before = await button.boundingBox();
  await button.click();

  const copied = page.getByRole("button", { name: "Copied: aqua generate -i BurntSushi/ripgrep" });
  await expect(copied).toBeVisible();
  await expect(copied.getByText("Copied", { exact: true })).toBeVisible();
  expect(await readClipboard(page)).toBe("aqua generate -i BurntSushi/ripgrep");
  expect((await copied.boundingBox())?.width).toBe(before?.width);
});

test("-g and --detail change the command and persist to Home after reload", async ({ page }) => {
  await page.goto("/packages/BurntSushi/ripgrep");
  const command = page.getByRole("main").locator("code", { hasText: /^aqua generate/ });
  await expect(command).toHaveText("aqua generate -i BurntSushi/ripgrep");

  await page.getByRole("checkbox", { name: /Global configuration/ }).check();
  await expect(command).toHaveText("aqua generate -i -g BurntSushi/ripgrep");
  await page.getByRole("checkbox", { name: /Include description and link/ }).check();
  await expect(command).toHaveText("aqua generate -i -g --detail BurntSushi/ripgrep");

  await page.reload();
  await expect(command).toHaveText("aqua generate -i -g --detail BurntSushi/ripgrep");
  await expect(page.getByRole("checkbox", { name: /Global configuration/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Include description and link/ })).toBeChecked();

  await page.getByRole("banner").getByRole("link", { name: "Aqua Finder" }).click();
  await waitForRegistry(page);
  await searchBox(page).fill("ripgrep");
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");
  await page
    .getByRole("button", { name: "Copy aqua generate command for BurntSushi/ripgrep" })
    .click();
  await expect(
    page.getByRole("button", { name: "Copied: aqua generate -i -g --detail BurntSushi/ripgrep" }),
  ).toBeVisible();
  expect(await readClipboard(page)).toBe("aqua generate -i -g --detail BurntSushi/ripgrep");
});

test("the chosen tool opens first on other detail pages and after reload", async ({ page }) => {
  const main = page.getByRole("main");
  await page.goto("/packages/BurntSushi/ripgrep");
  await main.getByRole("tab", { name: "mise" }).click();
  await expect(main.locator("code", { hasText: /^mise use/ })).toHaveText(
    "mise use aqua:BurntSushi/ripgrep",
  );

  await page.goto("/packages/hashicorp/vault");
  await expect(main.getByRole("tab", { name: "mise" })).toHaveAttribute("aria-selected", "true");
  await expect(main.locator("code", { hasText: /^mise use/ })).toHaveText(
    "mise use aqua:hashicorp/vault",
  );
  await page.reload();
  await expect(main.getByRole("tab", { name: "mise" })).toHaveAttribute("aria-selected", "true");
  await expect(main.locator("code", { hasText: /^mise use/ })).toHaveText(
    "mise use aqua:hashicorp/vault",
  );

  await page.goto("/packages/goss-org/goss/dgoss");
  await main.getByRole("tab", { name: "pnpm" }).click();
  await expect(
    main.getByText("pnpm's aqua: protocol installs only GitHub release packages."),
  ).toBeVisible();

  // The search result's copy button stays on aqua generate.
  await page.getByRole("banner").getByRole("link", { name: "Aqua Finder" }).click();
  await waitForRegistry(page);
  await searchBox(page).fill("ripgrep");
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");
  await page
    .getByRole("button", { name: "Copy aqua generate command for BurntSushi/ripgrep" })
    .click();
  expect(await readClipboard(page)).toBe("aqua generate -i BurntSushi/ripgrep");
});
