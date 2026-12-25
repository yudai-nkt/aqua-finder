import { readFileSync } from "node:fs";
import { expect, test as base, type Page } from "@playwright/test";

const FIXTURE = readFileSync(new URL("./fixtures/registry.yaml", import.meta.url), "utf-8");

/** How many packages the fixture holds: every entry starts with a line beginning "  - ". */
export const FIXTURE_PACKAGE_COUNT = FIXTURE.split("\n").filter((l) => l.startsWith("  - ")).length;

/** Every ref of the registry the app may ask for. */
const REGISTRY_URL = "https://raw.githubusercontent.com/aquaproj/aqua-registry/*/registry.yaml";

export type RegistryControl = {
  /** While true, the registry request answers HTTP 503. Read at request time. */
  failing: boolean;
  /**
   * Makes the registry body stall after its first `bytes` bytes until `release()` is called.
   * Call before the page loads.
   */
  holdAfter(bytes: number): Promise<void>;
  /** Lets a body held by `holdAfter` finish. */
  release(page: Page): Promise<void>;
};

type GlobalWithRelease = typeof globalThis & { __aquaReleaseRegistry?: () => void };

/** Runs in the page: wraps fetch so the registry body pauses after `holdAfter` bytes. */
function installRegistryHold(holdAfter: number) {
  const g = globalThis as GlobalWithRelease;
  const released = new Promise<void>((resolve) => {
    g.__aquaReleaseRegistry = resolve;
  });
  const originalFetch = g.fetch.bind(g);
  g.fetch = async (input, init) => {
    const res = await originalFetch(input, init);
    const url = input instanceof Request ? input.url : String(input);
    if (!url.endsWith("/registry.yaml") || !res.body) return res;
    const reader = res.body.getReader();
    let sent = 0;
    let rest: Uint8Array | null = null;
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (sent >= holdAfter) await released;
        let chunk = rest;
        rest = null;
        if (!chunk) {
          const { done, value } = await reader.read();
          if (done) return controller.close();
          chunk = value;
        }
        if (sent < holdAfter && sent + chunk.length > holdAfter) {
          rest = chunk.subarray(holdAfter - sent);
          chunk = chunk.subarray(0, holdAfter - sent);
        }
        sent += chunk.length;
        controller.enqueue(chunk);
      },
    });
    return new Response(body, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  };
}

export const test = base.extend<{ registry: RegistryControl }>({
  // Auto: every test gets the fixture registry and never talks to GitHub or Vercel.
  registry: [
    async ({ context }, use) => {
      const control: RegistryControl = {
        failing: false,
        holdAfter: async (bytes) => {
          await context.addInitScript(installRegistryHold, bytes);
        },
        release: (page) =>
          page.evaluate(() => (globalThis as GlobalWithRelease).__aquaReleaseRegistry?.()),
      };
      await context.route(REGISTRY_URL, (route) =>
        control.failing
          ? route.fulfill({ status: 503, body: "Service Unavailable" })
          : route.fulfill({
              status: 200,
              contentType: "text/plain; charset=utf-8",
              headers: { "access-control-allow-origin": "*" },
              body: FIXTURE,
            }),
      );
      // Vercel Web Analytics: the script and its beacons.
      await context.route("**/_vercel/insights/**", (route) =>
        route.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
      );
      await context.route("https://va.vercel-scripts.com/**", (route) =>
        route.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
      );
      await use(control);
    },
    { auto: true },
  ],
});

export { expect };

/** Waits until the footer reports the whole fixture registry as loaded. */
export async function waitForRegistry(page: Page): Promise<void> {
  await expect(
    page.getByRole("contentinfo").getByText(`${FIXTURE_PACKAGE_COUNT} packages`, { exact: true }),
  ).toBeVisible();
}

export function searchBox(page: Page) {
  return page.getByRole("searchbox");
}

/** The package names of the search results, in order. */
export function resultNames(page: Page) {
  return page.getByRole("main").getByRole("listitem").getByRole("link");
}

export function readClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}
