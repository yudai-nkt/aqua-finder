import { describe, expect, test } from "vitest";
import { createOwnerIndex, ownerOf } from "./owner.ts";
import { testPackage } from "./testPackage.ts";

describe("ownerOf", () => {
  test.each([
    ["hashicorp/terraform", "hashicorp"],
    ["goss-org/goss/dgoss", "goss-org"],
    ["golang.org/x/tools/gopls", "golang.org"],
    ["macstadium.com/orka3", "macstadium.com"],
    // Hosting sites: the account under the host is the owner.
    ["gitlab.com/gitlab-org/cli", "gitlab.com/gitlab-org"],
    ["gitlab.com/graphviz/graphviz", "gitlab.com/graphviz"],
    ["github.com/zeromicro/go-zero/tools/goctl", "github.com/zeromicro"],
    ["codeberg.org/mergiraf/mergiraf", "codeberg.org/mergiraf"],
    ["gitea.com/gitea/tea", "gitea.com/gitea"],
    ["sr.ht/~charles/rq", "sr.ht/~charles"],
  ])("%s is owned by %s", (name, owner) => {
    expect(ownerOf(name)).toBe(owner);
  });

  test.each([
    // crates.io names the package index, not who wrote the crate.
    "crates.io/eza",
    // Nothing to group by.
    "standalone",
    "gitlab.com/cli",
    "/leading",
  ])("%s has no owner", (name) => {
    expect(ownerOf(name)).toBeNull();
  });
});

describe("createOwnerIndex", () => {
  const packages = [
    testPackage("hashicorp/vault"),
    testPackage("hashicorp/terraform"),
    testPackage("hashicorp/packer"),
    testPackage("sharkdp/bat"),
    testPackage("crates.io/eza"),
    testPackage("crates.io/bat"),
    testPackage("gitlab.com/gitlab-org/cli"),
    testPackage("gitlab.com/gitlab-org/ci-cd/runner-tools/glci"),
    testPackage("gitlab.com/graphviz/graphviz"),
  ];

  test("lists the owner's other packages by name", () => {
    const index = createOwnerIndex();
    expect(index.others(packages, "hashicorp/terraform").map((p) => p.name)).toEqual([
      "hashicorp/packer",
      "hashicorp/vault",
    ]);
  });

  test("a package alone under its owner has none", () => {
    expect(createOwnerIndex().others(packages, "sharkdp/bat")).toEqual([]);
  });

  test("crates.io packages are never grouped together", () => {
    expect(createOwnerIndex().others(packages, "crates.io/eza")).toEqual([]);
  });

  test("hosting sites group by the account under the host", () => {
    const index = createOwnerIndex();
    expect(index.others(packages, "gitlab.com/gitlab-org/cli").map((p) => p.name)).toEqual([
      "gitlab.com/gitlab-org/ci-cd/runner-tools/glci",
    ]);
    expect(index.others(packages, "gitlab.com/graphviz/graphviz")).toEqual([]);
  });

  test("a name the registry doesn't list still finds its owner's packages", () => {
    expect(createOwnerIndex().others(packages, "hashicorp/consul")).toHaveLength(3);
  });

  test("builds the grouping once per package list", () => {
    const index = createOwnerIndex();
    const first = index.others(packages, "hashicorp/terraform");
    expect(index.others(packages, "hashicorp/vault")[0]).toBe(first[0]);
    // The returned lists are fresh, so a caller can't corrupt the index.
    first.length = 0;
    expect(index.others(packages, "hashicorp/terraform")).toHaveLength(2);
  });
});
