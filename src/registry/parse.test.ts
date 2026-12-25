import { describe, expect, test } from "vitest";
import { parseEntry } from "./parse.ts";
import { splitEntries } from "./split.ts";
import { chunksOf, collect, sampleText } from "./testUtils.ts";

const entries = await collect(splitEntries(chunksOf(sampleText, 4096)));
const byName = new Map(entries.map((e) => [parseEntry(e).name, parseEntry(e)]));
const get = (name: string) => {
  const p = byName.get(name);
  if (!p) throw new Error(`fixture has no ${name}`);
  return p;
};

describe("parseEntry", () => {
  test("jaq: name, repo, type, description", () => {
    const p = get("01mf02/jaq");
    expect(p.repo).toEqual({ owner: "01mf02", name: "jaq" });
    expect(p.type).toBe("github_release");
    expect(p.description).toBe("A jq clone focussed on correctness, speed, and simplicity");
  });

  test("1password/cli: name from `name`, type http, no repo", () => {
    const p = get("1password/cli");
    expect(p.type).toBe("http");
    expect(p.repo).toBeNull();
  });

  test("aliases are aliases[].name", () => {
    expect(get("goss-org/goss/dcgoss").aliases).toEqual(["aelsabbahy/goss/dcgoss"]);
  });

  test("block-scalar description is a trimmed string", () => {
    const d = get("containerd/stargz-snapshotter").description;
    expect(d?.startsWith("Fast container image distribution plugin with lazy pulling\n")).toBe(
      true,
    );
    expect(d).toBe(d?.trim());
  });

  test("search_words map to searchWords", () => {
    expect(get("kubernetes-sigs/controller-tools/controller-gen").searchWords).toEqual([
      "kubebuilder",
    ]);
  });

  test("missing supported_envs is null; present ones are kept", () => {
    expect(get("01mf02/jaq").supportedEnvs).toBeNull();
    expect(get("goss-org/goss/dcgoss").supportedEnvs).toEqual(["darwin", "linux"]);
  });

  test("commands come from files[].name, else repo_name", () => {
    expect(get("1password/cli").commands).toEqual(["op"]);
    expect(get("01mf02/jaq").commands).toEqual(["jaq"]);
  });

  test("entry that starts with repo_owner parses", () => {
    expect(get("golang/go").type).toBe("http");
  });

  test("entry preceded by 2-space comment lines parses", () => {
    expect(get("NetApp/trident/tridentctl").description).toBe(
      "Storage orchestrator for containers",
    );
  });

  test("commands include files declared in version_overrides and overrides, de-duplicated", () => {
    const p = parseEntry(
      [
        "  - type: github_release",
        "    repo_owner: BurntSushi",
        "    repo_name: ripgrep",
        '    version_constraint: "false"',
        "    version_overrides:",
        '      - version_constraint: semver("< 0.1.0")',
        "        files:",
        "          - name: xrep",
        '      - version_constraint: "true"',
        "        files:",
        "          - name: rg",
        "        overrides:",
        "          - goos: windows",
        "            files:",
        "              - name: rg",
      ].join("\n"),
    );
    expect(p.commands).toEqual(["xrep", "rg"]);
  });

  test("go_install entry without name or repo is named by its path", () => {
    const p = parseEntry(
      [
        "  - type: go_install",
        "    path: golang.org/x/perf/cmd/benchstat",
        "    description: Benchstat computes and compares statistics about benchmarks",
      ].join("\n"),
    );
    expect(p.name).toBe("golang.org/x/perf/cmd/benchstat");
    expect(p.commands).toEqual(["benchstat"]);
  });

  test("invalid YAML throws", () => {
    expect(() => parseEntry("  - : [")).toThrow();
  });
});
