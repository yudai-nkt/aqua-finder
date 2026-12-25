import { expect, test } from "vitest";
import { packageFileUrl, registryFileUrl } from "./config.ts";

test("registryFileUrl points at the package's file under pkgs/ on GitHub", () => {
  expect(registryFileUrl("BurntSushi/ripgrep")).toBe(
    "https://github.com/aquaproj/aqua-registry/blob/main/pkgs/BurntSushi/ripgrep/registry.yaml",
  );
  expect(registryFileUrl("golang.org/x/perf/cmd/benchstat", "v4.610.0")).toBe(
    "https://github.com/aquaproj/aqua-registry/blob/v4.610.0/pkgs/golang.org/x/perf/cmd/benchstat/registry.yaml",
  );
});

test("packageFileUrl points at the package's raw file under pkgs/", () => {
  expect(packageFileUrl("BurntSushi/ripgrep")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/BurntSushi/ripgrep/registry.yaml",
  );
  expect(packageFileUrl("NetApp/trident/tridentctl", "v4.610.0")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/v4.610.0/pkgs/NetApp/trident/tridentctl/registry.yaml",
  );
});

test("packageFileUrl escapes each segment, so a '#' or '?' stays in the path", () => {
  expect(packageFileUrl("_go/sigsum.org/sigsum-go#cmd/sigsum-key")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/_go/sigsum.org/sigsum-go%23cmd/sigsum-key/registry.yaml",
  );
});
