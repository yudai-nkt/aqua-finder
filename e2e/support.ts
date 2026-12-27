import { existsSync, readFileSync } from "node:fs";
import { expect, test as base, type Page } from "@playwright/test";

const FIXTURE = readFileSync(new URL("./fixtures/registry.yaml", import.meta.url), "utf-8");

/** How many packages the fixture holds: every entry starts with a line beginning "  - ". */
export const FIXTURE_PACKAGE_COUNT = FIXTURE.split("\n").filter((l) => l.startsWith("  - ")).length;

/** The whole registry, at any ref. */
const REGISTRY_PATH = /^\/aquaproj\/aqua-registry\/[^/]+\/registry\.yaml$/;
/** One package's own file, at any ref; the capture is the URL-escaped package name. */
const PACKAGE_FILE_PATH = /^\/aquaproj\/aqua-registry\/[^/]+\/pkgs\/(.+)\/registry\.yaml$/;
/** One package's pkg.yaml (its CI version list), at any ref; the capture is the escaped name. */
const PKG_YAML_PATH = /^\/aquaproj\/aqua-registry\/[^/]+\/pkgs\/(.+)\/pkg\.yaml$/;

/**
 * Per-package files for a few fixture packages, laid out as aqua-registry's pkgs/ (registry.yaml
 * holds the fixture's entry verbatim; pkg.yaml is upstream's). Other names answer 404, as GitHub
 * does for aliases.
 */
function packageFile(escapedName: string, file = "registry.yaml"): string | null {
  const name = escapedName.split("/").map(decodeURIComponent).join("/");
  if (name.split("/").some((segment) => segment === ".." || segment === "")) return null;
  const url = new URL(`./fixtures/pkgs/${name}/${file}`, import.meta.url);
  return existsSync(url) ? readFileSync(url, "utf-8") : null;
}

const plainText = {
  contentType: "text/plain; charset=utf-8",
  headers: { "access-control-allow-origin": "*" },
};

export type RegistryControl = {
  /** While true, the registry request answers HTTP 503. Read at request time. */
  failing: boolean;
  /**
   * How per-package file requests are answered, read at request time: "fixture" serves
   * e2e/fixtures/pkgs (404 for other names), "network-error" fails them like a dropped connection,
   * "pending" never answers.
   */
  packageFiles: "fixture" | "network-error" | "pending";
  /** Per-package file requests seen so far, as URL paths. */
  packageFileRequests: string[];
  /** pkg.yaml requests seen so far, as URL paths; always answered from e2e/fixtures/pkgs or 404. */
  pkgYamlRequests: string[];
  /** Any other raw.githubusercontent.com requests seen so far (all aborted), as URL paths. */
  otherRequests: string[];
  /**
   * Makes the registry body stall after its first `bytes` bytes until `release()` is called.
   * Call before the page loads.
   */
  holdAfter(bytes: number): Promise<void>;
  /** Lets a body held by `holdAfter` finish. */
  release(page: Page): Promise<void>;
};

type GlobalWithRelease = typeof globalThis & { __aquaReleaseRegistry?: () => void };

/** Runs in the page: wraps fetch so the whole registry's body pauses after `holdAfter` bytes. */
function installRegistryHold(holdAfter: number) {
  const g = globalThis as GlobalWithRelease;
  const released = new Promise<void>((resolve) => {
    g.__aquaReleaseRegistry = resolve;
  });
  const originalFetch = g.fetch.bind(g);
  g.fetch = async (input, init) => {
    const res = await originalFetch(input, init);
    const url = input instanceof Request ? input.url : String(input);
    // Only the whole registry: a package's own file (…/pkgs/<name>/registry.yaml) is not held.
    const isRegistry = /^\/aquaproj\/aqua-registry\/[^/]+\/registry\.yaml$/.test(
      new URL(url, location.href).pathname,
    );
    if (!isRegistry || !res.body) return res;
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
        packageFiles: "fixture",
        packageFileRequests: [],
        pkgYamlRequests: [],
        otherRequests: [],
        holdAfter: async (bytes) => {
          await context.addInitScript(installRegistryHold, bytes);
        },
        release: (page) =>
          page.evaluate(() => (globalThis as GlobalWithRelease).__aquaReleaseRegistry?.()),
      };
      // Everything on raw.githubusercontent.com, so no request can reach the real host: the whole
      // registry, a package's own file, its pkg.yaml, and an abort for anything else.
      await context.route("https://raw.githubusercontent.com/**", (route) => {
        const path = new URL(route.request().url()).pathname;
        if (REGISTRY_PATH.test(path)) {
          return control.failing
            ? route.fulfill({ status: 503, body: "Service Unavailable" })
            : route.fulfill({ status: 200, ...plainText, body: FIXTURE });
        }
        const escapedName = PACKAGE_FILE_PATH.exec(path)?.[1];
        if (escapedName !== undefined) {
          control.packageFileRequests.push(path);
          if (control.packageFiles === "network-error") return route.abort("failed");
          if (control.packageFiles === "pending") return new Promise<void>(() => {});
          const body = packageFile(escapedName);
          return body === null
            ? route.fulfill({ status: 404, ...plainText, body: "404: Not Found" })
            : route.fulfill({ status: 200, ...plainText, body });
        }
        const pkgYamlName = PKG_YAML_PATH.exec(path)?.[1];
        if (pkgYamlName !== undefined) {
          control.pkgYamlRequests.push(path);
          const body = packageFile(pkgYamlName, "pkg.yaml");
          return body === null
            ? route.fulfill({ status: 404, ...plainText, body: "404: Not Found" })
            : route.fulfill({ status: 200, ...plainText, body });
        }
        control.otherRequests.push(path);
        return route.abort("blockedbyclient");
      });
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

/** The registry's load status, which the layout exposes as `data-registry` on its shell. */
export function registryStatus(page: Page) {
  return page.locator("[data-registry]");
}

/** Waits until the whole fixture registry has loaded. */
export async function waitForRegistry(page: Page): Promise<void> {
  await expect(registryStatus(page)).toHaveAttribute("data-registry", "done");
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
