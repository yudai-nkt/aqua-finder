import { expect, test } from "vitest";
import { registryFileUrl } from "./config.ts";

test("registryFileUrl points at the package's file under pkgs/ on GitHub", () => {
  expect(registryFileUrl("BurntSushi/ripgrep")).toBe(
    "https://github.com/aquaproj/aqua-registry/blob/main/pkgs/BurntSushi/ripgrep/registry.yaml",
  );
  expect(registryFileUrl("golang.org/x/perf/cmd/benchstat", "v4.610.0")).toBe(
    "https://github.com/aquaproj/aqua-registry/blob/v4.610.0/pkgs/golang.org/x/perf/cmd/benchstat/registry.yaml",
  );
});
