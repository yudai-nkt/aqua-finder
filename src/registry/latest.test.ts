import { describe, expect, test } from "vitest";
import { matchesNewestVersion, newestSettings } from "./latest.ts";

describe("matchesNewestVersion", () => {
  // Every expression shape below is copied from aqua-registry (2026-12-25).
  test.each([
    ["true", true],
    ["false", false],
    ['semver(">= 0.37.0")', true],
    ['semver("> 0.5.0")', true],
    ['semver(">= 2.0.0-nightly")', true],
    ['semver("!= 1.2.3")', true],
    ['semver("<= 0.10.16")', false],
    ['semver("< 4.0.0")', false],
    ['semver("= 0.4.7")', false],
    ['semver(">= 1.0.0, < 2.0.0")', false],
    ['semver(">=1.0.0, < 2.0.0")', false],
    ['semverWithVersion(">= 1.8.0", trimPrefix(Version, "knative-"))', true],
    ['semverWithVersion("<= 0.5.0", trimPrefix(Version, "release-cli-"))', false],
    ['Version == "v1.8.3"', false],
    ['SemVer == "v1.0.0"', false],
    ['Version in ["v1.0.0", "v1.0.1"]', false],
    ['Version == "v0.0.1" || semver(">= 1.2.0")', true],
    ['Version in ["v1", "v2"] or semver("< 0.3.0")', false],
    ['semver("< 2.0.0") and not (Version startsWith "v2.0.0-rc")', false],
    ['(semver(">= 1") && semver("<= 2")) || semver(">= 3")', true],
  ])("%s → %s", (constraint, expected) => {
    expect(matchesNewestVersion(constraint)).toBe(expected);
  });

  test.each([
    'Version startsWith "nightly-"',
    'Version contains "-dev"',
    'Version matches "^[0-9]+$"',
    'not (Version startsWith "cli-v")',
    'Version startsWith "release-cli-" and semverWithVersion(">= 0.6.0", trimPrefix(Version, "release-cli-"))',
    "something aqua added later(Version)",
  ])("%s is unknown (null)", (constraint) => {
    expect(matchesNewestVersion(constraint)).toBeNull();
  });

  test("unknown or false is unknown; unknown or true is true", () => {
    expect(matchesNewestVersion('Version startsWith "x" || Version == "v1"')).toBeNull();
    expect(matchesNewestVersion('Version startsWith "x" or semver("< 1.0.0")')).toBeNull();
    expect(matchesNewestVersion('Version startsWith "x" || semver(">= 1.0.0")')).toBe(true);
  });

  test("unknown and false is false; not of unknown stays unknown", () => {
    expect(matchesNewestVersion('Version contains "x" and semver("< 1.0.0")')).toBe(false);
    expect(matchesNewestVersion('!(Version contains "x")')).toBeNull();
    expect(matchesNewestVersion('not (not (Version contains "x"))')).toBeNull();
  });

  test("an absent constraint matches", () => {
    expect(matchesNewestVersion(undefined)).toBe(true);
  });
});

describe("newestSettings", () => {
  const entry = (over: Record<string, unknown>) => ({ supported_envs: ["darwin"], ...over });

  test("no version_constraint: the top level, overrides ignored (as aqua does)", () => {
    const e = entry({
      version_overrides: [{ version_constraint: "true", supported_envs: ["linux"] }],
    });
    expect(newestSettings(e).supported_envs).toEqual(["darwin"]);
  });

  test("an empty top-level constraint is no constraint: the top level, overrides ignored (as aqua does)", () => {
    const e = entry({
      version_constraint: "",
      version_overrides: [{ version_constraint: "true", supported_envs: ["linux"] }],
    });
    expect(newestSettings(e).supported_envs).toEqual(["darwin"]);
  });

  test("an unknown top-level constraint moves on to the overrides", () => {
    const e = entry({
      version_constraint: 'Version startsWith "v"',
      version_overrides: [{ version_constraint: "true", supported_envs: ["linux"] }],
    });
    expect(newestSettings(e).supported_envs).toEqual(["linux"]);
  });

  test("the first override that matches wins, not the last", () => {
    const e = entry({
      version_constraint: "false",
      version_overrides: [
        { version_constraint: 'semver(">= 2.0.0")', supported_envs: ["windows"] },
        { version_constraint: "true", supported_envs: ["linux"] },
      ],
    });
    expect(newestSettings(e).supported_envs).toEqual(["windows"]);
  });

  test("an override whose match is unknown is skipped", () => {
    const e = entry({
      version_constraint: "false",
      version_overrides: [
        { version_constraint: 'Version startsWith "nightly-"', supported_envs: ["windows"] },
        { version_constraint: "true", supported_envs: ["linux"] },
      ],
    });
    expect(newestSettings(e).supported_envs).toEqual(["linux"]);
  });

  test("nothing matches: the top level", () => {
    const e = entry({
      version_constraint: "false",
      version_overrides: [{ version_constraint: 'Version == "v1"', supported_envs: ["linux"] }],
    });
    expect(newestSettings(e).supported_envs).toEqual(["darwin"]);
  });

  test("override fields replace the top level's whole; absent or null ones are inherited", () => {
    const e = {
      files: [{ name: "a" }, { name: "b" }],
      checksum: { type: "github_release", asset: "sums.txt" },
      cosign: { opts: ["--x"] },
      version_constraint: "false",
      version_overrides: [
        {
          version_constraint: "true",
          files: [{ name: "c" }],
          checksum: { enabled: false },
          cosign: null,
        },
      ],
    };
    const s = newestSettings(e);
    expect(s.files).toEqual([{ name: "c" }]);
    expect(s.checksum).toEqual({ enabled: false });
    expect(s.cosign).toEqual({ opts: ["--x"] });
  });

  test('an empty string in a plain string field is inherited, as aqua\'s `!= ""` checks do', () => {
    const e = {
      type: "github_release",
      asset: "tool-{{.OS}}",
      format: "tar.gz",
      version_prefix: "v",
      version_constraint: "false",
      version_overrides: [
        { version_constraint: "true", type: "", asset: "", format: "zip", version_prefix: "" },
      ],
    };
    const s = newestSettings(e);
    expect(s.type).toBe("github_release");
    expect(s.asset).toBe("tool-{{.OS}}");
    expect(s.format).toBe("zip");
    // version_prefix is a pointer in aqua (*string): "" does override it.
    expect(s.version_prefix).toBe("");
  });

  test("a type change drops what that type cannot use (aqua's resetByPkgType)", () => {
    const e = {
      type: "github_release",
      slsa_provenance: { type: "github_release" },
      github_artifact_attestations: {},
      cosign: { opts: ["--x"] },
      checksum: { type: "github_release" },
      version_constraint: "false",
      version_overrides: [{ version_constraint: "true", type: "go_install" }],
    };
    const s = newestSettings(e);
    expect(s.type).toBe("go_install");
    expect(s.slsa_provenance).toBeUndefined();
    expect(s.github_artifact_attestations).toBeUndefined();
    expect(s.cosign).toBeUndefined();
    expect(s.checksum).toEqual({ type: "github_release" });
  });
});
