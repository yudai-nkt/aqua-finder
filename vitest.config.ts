import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        // The React Compiler, as in vite.config.ts, so the components under test are the ones that
        // ship. Not the FUNSTACK Static plugin: the tests mount client components directly.
        plugins: [react({ compiler: true })],
        test: {
          name: "browser",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["src/test/browserSetup.ts"],
          // Process CSS (Vitest skips it by default) and scope CSS Modules as Vite does in the app.
          css: { include: /.+/, modules: { classNameStrategy: "scoped" } },
          // One file at a time: the pages share one system clipboard, so two files copying at once
          // would read each other's text.
          fileParallelism: false,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              // CopyButton writes to the clipboard; the tests read it back.
              contextOptions: { permissions: ["clipboard-read", "clipboard-write"] },
            }),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
