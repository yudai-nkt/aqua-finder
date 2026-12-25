import { expect, resultNames, searchBox, test, waitForRegistry } from "./support.ts";

type UrgentProbe = typeof globalThis & { __aquaUrgentSearches?: number[] };

// searchPackages leaves a User Timing mark per call (src/search/search.ts). The search must run
// only in the deferred render of each keystroke, never in the urgent one. Two checks:
// - typing N keys, one deferred render at a time, calls it exactly N times (not 2N: the urgent
//   render re-running it, as React Compiler once made it do);
// - no call happens during a keystroke's urgent render (searching the non-deferred query would
//   keep the count at N but block every keystroke on the search).
test("search stays off the urgent render: one search per keystroke", async ({ page }) => {
  await page.goto("/");
  await waitForRegistry(page);
  await searchBox(page).focus();
  const marks = () =>
    page.evaluate(() => performance.getEntriesByName("aqua:search", "mark").length);

  await page.evaluate(() => {
    const g = globalThis as UrgentProbe;
    const count = () => performance.getEntriesByName("aqua:search", "mark").length;
    g.__aquaUrgentSearches = [];
    // A window capture listener runs before React's root listener. React renders the urgent
    // (discrete input) update before this event's later microtasks, and the deferred render in
    // a later task, so marks added in between belong to the urgent render.
    addEventListener(
      "input",
      () => {
        const before = count();
        addEventListener(
          "input",
          () => queueMicrotask(() => g.__aquaUrgentSearches!.push(count() - before)),
          { once: true },
        );
      },
      { capture: true },
    );
    performance.clearMarks("aqua:search");
  });

  const keys = "ripgrep";
  for (const [i, key] of [...keys].entries()) {
    await page.keyboard.press(key);
    // Let this key's deferred render commit before the next key, so none is skipped.
    await expect.poll(marks).toBeGreaterThanOrEqual(i + 1);
    await page.waitForTimeout(50);
  }
  await expect(resultNames(page).first()).toHaveText("BurntSushi/ripgrep");
  expect(await marks()).toBe(keys.length);
  expect(await page.evaluate(() => (globalThis as UrgentProbe).__aquaUrgentSearches)).toEqual(
    Array.from(keys, () => 0),
  );
});
