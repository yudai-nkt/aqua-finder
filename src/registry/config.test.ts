import { expect, test } from "vitest";
import { packageFileUrl, pkgYamlUrl, registryFileUrl } from "./config.ts";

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

test("packageFileUrl stores a '#' name under '/', as aqua-registry does", () => {
  expect(packageFileUrl("_go/sigsum.org/sigsum-go#cmd/sigsum-key")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/_go/sigsum.org/sigsum-go/cmd/sigsum-key/registry.yaml",
  );
});

test("packageFileUrl escapes each segment, so a '?' stays in the path", () => {
  expect(packageFileUrl("a/b?c")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/a/b%3Fc/registry.yaml",
  );
});

test("registryFileUrl stores a '#' name under '/', so the link does not stop at a fragment", () => {
  expect(registryFileUrl("_go/sigsum.org/sigsum-go#cmd/sigsum-key")).toBe(
    "https://github.com/aquaproj/aqua-registry/blob/main/pkgs/_go/sigsum.org/sigsum-go/cmd/sigsum-key/registry.yaml",
  );
});

test("pkgYamlUrl points at the package's raw pkg.yaml, with '#' stored under '/'", () => {
  expect(pkgYamlUrl("BurntSushi/ripgrep")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/main/pkgs/BurntSushi/ripgrep/pkg.yaml",
  );
  expect(pkgYamlUrl("_go/sigsum.org/sigsum-go#cmd/sigsum-key", "v4.610.0")).toBe(
    "https://raw.githubusercontent.com/aquaproj/aqua-registry/v4.610.0/pkgs/_go/sigsum.org/sigsum-go/cmd/sigsum-key/pkg.yaml",
  );
});
