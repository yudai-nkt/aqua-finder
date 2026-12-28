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

test("-g changes the command and persists to Home after reload", async ({ page }) => {
  await page.goto("/packages/BurntSushi/ripgrep");
  const command = page.getByRole("main").locator("code", { hasText: /^aqua generate/ });
  await expect(command).toHaveText("aqua generate -i BurntSushi/ripgrep");

  const globalSwitch = page.getByRole("switch", { name: "Install globally" });
  await globalSwitch.check();
  await expect(command).toHaveText("aqua generate -i -g BurntSushi/ripgrep");

  await page.reload();
  await expect(command).toHaveText("aqua generate -i -g BurntSushi/ripgrep");
  await expect(globalSwitch).toBeChecked();

  await page.getByRole("banner").getByRole("link", { name: "Aqua Finder" }).click();
  await waitForRegistry(page);
  await searchBox(page).fill("ripgrep");
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");
  await page
    .getByRole("button", { name: "Copy aqua generate command for BurntSushi/ripgrep" })
    .click();
  await expect(
    page.getByRole("button", { name: "Copied: aqua generate -i -g BurntSushi/ripgrep" }),
  ).toBeVisible();
  expect(await readClipboard(page)).toBe("aqua generate -i -g BurntSushi/ripgrep");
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

test("pnpm names the dependency after the package's command when the name says otherwise", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const pnpm = main.locator("code", { hasText: /^pnpm add/ });
  await page.goto("/packages/BurntSushi/ripgrep");
  await main.getByRole("tab", { name: "pnpm" }).click();
  await expect(pnpm).toHaveText("pnpm add -D rg@aqua:BurntSushi/ripgrep");
  // The same once the whole registry stands behind the page.
  await waitForRegistry(page);
  await expect(pnpm).toHaveText("pnpm add -D rg@aqua:BurntSushi/ripgrep");

  // Named after its command already: no alias.
  await page.goto("/packages/NetApp/trident/tridentctl");
  await expect(pnpm).toHaveText("pnpm add -D aqua:NetApp/trident/tridentctl");
});

test("in forced colors the switch keeps an outline and its two states look different", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/packages/BurntSushi/ripgrep");
  const globalSwitch = page.getByRole("switch", { name: "Install globally" });
  // The track's background-color transition starts on check(); read the colors once it and the
  // thumb's have finished, or the track can still show the off color.
  const look = () =>
    globalSwitch.evaluate(async (el) => {
      await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
      const s = getComputedStyle(el);
      const thumb = getComputedStyle(el, "::before");
      return {
        border: `${s.borderTopStyle} ${s.borderTopWidth}`,
        track: s.backgroundColor,
        thumb: thumb.backgroundColor,
      };
    });
  const off = await look();
  expect(off.border).not.toMatch(/^none|0px$/);
  expect(off.thumb).not.toBe(off.track);
  await globalSwitch.check();
  const on = await look();
  expect(on.track).not.toBe(off.track);
});
