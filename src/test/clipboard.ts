import { page } from "vitest/browser";

/**
 * Empties the system clipboard, so a test can only pass by writing to it. Clicks the page first:
 * Chromium refuses clipboard access from a document that does not have focus.
 */
export async function clearClipboard(): Promise<void> {
  await page.elementLocator(document.body).click();
  await navigator.clipboard.writeText("");
}
