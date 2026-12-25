import type { Package } from "../registry/types.ts";

/** Builds a Package for tests; unspecified fields get neutral defaults. */
export function testPackage(name: string, extra: Partial<Package> = {}): Package {
  return {
    name,
    description: null,
    repo: null,
    type: "github_release",
    aliases: [],
    commands: [name.split("/").at(-1)!],
    latestCommands: [name.split("/").at(-1)!],
    searchWords: [],
    supportedEnvs: null,
    verification: [],
    link: null,
    ...extra,
  };
}
