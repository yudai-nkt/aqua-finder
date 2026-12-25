import { describe, expect, test } from "vitest";
import { testPackage as p } from "../packages/testPackage.ts";
import { exactMatches, searchPackages } from "./search.ts";

const pkgs = [
  p("phiresky/ripgrep-all", { description: "ripgrep, but also search in PDFs" }),
  p("someone/grep-helper", { description: "Wraps ripgrep for editors" }),
  p("BurntSushi/ripgrep", {
    commands: ["rg"],
    description: "ripgrep recursively searches directories",
  }),
  p("terraform-docs/terraform-docs"),
  p("hashicorp/terraform", { description: "Terraform enables you to ..." }),
  p("k1LoW/gh-do"),
  p("cli/cli", { commands: ["gh"], description: "GitHub’s official command line tool" }),
  p("kubernetes/kubernetes/kubectl"),
  p("goss-org/goss/dcgoss", { aliases: ["aelsabbahy/goss/dcgoss"] }),
  p("kubernetes-sigs/controller-tools/controller-gen", { searchWords: ["kubebuilder"] }),
];
const names = (r: { name: string }[]) => r.map((x) => x.name);

describe("searchPackages", () => {
  test("empty or blank query returns nothing", () => {
    expect(searchPackages(pkgs, "")).toEqual([]);
    expect(searchPackages(pkgs, "   ")).toEqual([]);
  });

  test("name match ranks above description-only match", () => {
    const r = names(searchPackages(pkgs, "ripgrep"));
    expect(r[0]).toBe("BurntSushi/ripgrep");
    expect(r.indexOf("someone/grep-helper")).toBeGreaterThan(r.indexOf("phiresky/ripgrep-all"));
  });

  test("exact tier: last name segment comes first", () => {
    expect(names(searchPackages(pkgs, "terraform"))[0]).toBe("hashicorp/terraform");
  });

  test("exact tier: command name comes first", () => {
    expect(names(searchPackages(pkgs, "gh"))[0]).toBe("cli/cli");
    expect(names(searchPackages(pkgs, "rg"))[0]).toBe("BurntSushi/ripgrep");
  });

  test("exact tier is case-insensitive", () => {
    expect(names(searchPackages(pkgs, "TERRAFORM"))[0]).toBe("hashicorp/terraform");
  });

  test("no duplicates between exact tier and fuzzy results", () => {
    const r = names(searchPackages(pkgs, "terraform"));
    expect(new Set(r).size).toBe(r.length);
  });

  test("tolerates a single typo", () => {
    expect(names(searchPackages(pkgs, "kubctl"))).toContain("kubernetes/kubernetes/kubectl");
  });

  test("matches via alias, search word and command name", () => {
    expect(names(searchPackages(pkgs, "aelsabbahy"))).toContain("goss-org/goss/dcgoss");
    expect(names(searchPackages(pkgs, "kubebuilder"))).toContain(
      "kubernetes-sigs/controller-tools/controller-gen",
    );
    expect(names(searchPackages(pkgs, "rg"))).toContain("BurntSushi/ripgrep");
  });

  test("honours limit", () => {
    expect(searchPackages(pkgs, "r", 2)).toHaveLength(2);
  });

  test("regex-like input does not throw", () => {
    expect(() => searchPackages(pkgs, "([")).not.toThrow();
  });
});

describe("exactMatches", () => {
  test("matches alias last segment", () => {
    expect(names(exactMatches(pkgs, "dcgoss"))).toEqual(["goss-org/goss/dcgoss"]);
  });
});
