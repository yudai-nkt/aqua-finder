import { defineConfig, devices } from "@playwright/test";

const PORT = 4202;
const CI = !!process.env["CI"];

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // The production build, not `vite dev`: dev renders twice under StrictMode, which once hid a
    // regression that only showed up in production.
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    // The preview server answers HTML routes only to `Accept: text/html`; a built asset is a plain
    // static file, so it signals readiness for any request.
    url: `http://localhost:${PORT}/index.html`,
    // Always rebuild, so a test never runs against a stale dist/.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
