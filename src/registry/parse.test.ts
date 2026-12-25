import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parseEntry } from "./parse.ts";
import { splitEntries } from "./split.ts";
import { chunksOf, collect, sampleText } from "./testUtils.ts";
import type { Package } from "./types.ts";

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

const latestText = readFileSync(new URL("./__fixtures__/latest.yaml", import.meta.url), "utf8");
const latest = new Map<string, Package>(
  (await collect(splitEntries(chunksOf(latestText, 4096)))).map((e) => [
    parseEntry(e).name,
    parseEntry(e),
  ]),
);

describe("parseEntry: the newest version's settings (real entries in __fixtures__/latest.yaml)", () => {
  const of = (name: string) => {
    const p = latest.get(name);
    if (!p) throw new Error(`latest.yaml has no ${name}`);
    return p;
  };

  test('1xyz/pryrite: supported_envs only in the trailing "true" override', () => {
    expect(of("1xyz/pryrite").supportedEnvs).toEqual(["linux", "darwin"]);
    expect(of("1xyz/pryrite").latestCommands).toEqual(["pryrite"]);
    expect(of("1xyz/pryrite").verification).toEqual([]);
  });

  test('golang/tools/godoc: the first matching override wins over the trailing "true"', () => {
    // Its `>= 0.37.0` override carries only an error_message, so the newest version keeps the
    // top level's (absent) path and files: the command is the name's last segment, as in aqua.
    expect(of("golang/tools/godoc").latestCommands).toEqual(["godoc"]);
    expect(of("golang/tools/godoc").supportedEnvs).toBeNull();
  });

  test("github/licensed: a constrained last override (`>= 4.0.0`) keeps the top level's envs", () => {
    expect(of("github/licensed").supportedEnvs).toEqual(["linux/amd64", "darwin"]);
  });

  test("git-lfs/git-lfs: a top-level lower bound matches; checksum.enabled: false is no verification", () => {
    expect(of("git-lfs/git-lfs").latestCommands).toEqual(["git-lfs"]);
    expect(of("git-lfs/git-lfs").verification).toEqual([]);
  });

  test("minio/mc: no overrides; checksum and minisign", () => {
    expect(of("minio/mc").verification).toEqual(["checksum", "minisign"]);
    expect(of("minio/mc").latestCommands).toEqual(["mc"]);
  });

  test("regclient/regclient/regctl: cosign from the override; files from the top level", () => {
    expect(of("regclient/regclient/regctl").verification).toEqual(["cosign"]);
    expect(of("regclient/regclient/regctl").latestCommands).toEqual(["regctl"]);
    expect(of("regclient/regclient/regctl").supportedEnvs).toEqual(["darwin", "linux", "amd64"]);
  });

  test("suzuki-shunsuke/ghtkn: slsa disabled by the override, attestations inherited, cosign on the checksum file", () => {
    expect(of("suzuki-shunsuke/ghtkn").verification).toEqual([
      "checksum",
      "cosign",
      "github_artifact_attestations",
    ]);
  });

  test("ianlewis/todos: SLSA provenance", () => {
    expect(of("ianlewis/todos").verification).toEqual(["slsa_provenance"]);
  });

  test("junior/kcx: checksum signed with cosign, plus attestations", () => {
    expect(of("junior/kcx").verification).toEqual([
      "checksum",
      "cosign",
      "github_artifact_attestations",
    ]);
  });

  test("anthropics/claude-code: the type is the newest version's (http at the top, github_release now)", () => {
    expect(of("anthropics/claude-code").type).toBe("github_release");
  });

  test("search's commands stay the union across versions", () => {
    expect(of("golang/tools/godoc").commands).toEqual(["tools"]);
  });
});

describe("parseEntry: newest-version commands", () => {
  test("files of the newest version plus its per-OS overrides, de-duplicated; older versions' are left out", () => {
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
        "              - name: rg-helper",
      ].join("\n"),
    );
    expect(p.latestCommands).toEqual(["rg", "rg-helper"]);
    expect(p.commands).toEqual(["xrep", "rg", "rg-helper"]);
  });

  test("no files: aqua's default command, the last segment of `name` when given", () => {
    const p = parseEntry(
      [
        "  - name: owner/repo/tool",
        "    type: github_release",
        "    repo_owner: owner",
        "    repo_name: repo",
      ].join("\n"),
    );
    expect(p.latestCommands).toEqual(["tool"]);
  });

  test("files: [] counts as no files", () => {
    const p = parseEntry(
      ["  - type: github_release", "    repo_owner: o", "    repo_name: r", "    files: []"].join(
        "\n",
      ),
    );
    expect(p.latestCommands).toEqual(["r"]);
  });
});

describe("parseEntry: verification defaults and checksum-file signatures", () => {
  const verification = (lines: string[]) =>
    parseEntry(
      ["  - type: github_release", "    repo_owner: o", "    repo_name: r", ...lines].join("\n"),
    ).verification;

  test("bufbuild/buf: minisign on the checksum file counts as Minisign", () => {
    expect(latest.get("bufbuild/buf")?.verification).toEqual(["checksum", "minisign"]);
  });

  test("attestations on the checksum file count as Artifact Attestations", () => {
    expect(
      verification([
        "    checksum:",
        "      type: github_release",
        "      asset: checksums.txt",
        "      github_artifact_attestations:",
        "        signer_workflow: o/r/.github/workflows/release.yml",
      ]),
    ).toEqual(["checksum", "github_artifact_attestations"]);
  });

  test.each([
    "opts:\n      - --key",
    "signature: {type: github_release}",
    "certificate: {type: github_release}",
    "key: {type: github_release}",
    "bundle: {type: github_release}",
  ])("cosign is enabled by default when it sets %s", (field) => {
    expect(verification(["    cosign:", `      ${field}`])).toEqual(["cosign"]);
  });

  test("cosign with none of opts/signature/certificate/key/bundle, empty opts, or enabled: false is not configured", () => {
    expect(verification(["    cosign:", "      opts: []"])).toEqual([]);
    expect(
      verification(["    cosign:", "      enabled: false", "      opts:", "        - --key"]),
    ).toEqual([]);
  });

  test("SLSA provenance is enabled by default only when it sets a type", () => {
    expect(verification(["    slsa_provenance:", "      type: github_release"])).toEqual([
      "slsa_provenance",
    ]);
    expect(verification(["    slsa_provenance:", "      asset: x.intoto.jsonl"])).toEqual([]);
    expect(
      verification(["    slsa_provenance:", "      type: github_release", "      enabled: false"]),
    ).toEqual([]);
  });

  test("signatures on the checksum file are ignored when checksum itself is disabled", () => {
    expect(
      verification([
        "    checksum:",
        "      enabled: false",
        "      cosign:",
        "        opts:",
        "          - --key",
        "      minisign:",
        "        type: github_release",
        "      github_artifact_attestations:",
        "        signer_workflow: o/r/.github/workflows/release.yml",
      ]),
    ).toEqual([]);
  });
});
