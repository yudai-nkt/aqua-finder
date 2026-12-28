import type { Package } from "../registry/types.ts";

export type GenerateFlags = { global: boolean };

export const DEFAULT_GENERATE_FLAGS: GenerateFlags = { global: false };

/** `aqua generate -i [-g] <name>` */
export function aquaGenerateCommand(
  name: string,
  flags: GenerateFlags = DEFAULT_GENERATE_FLAGS,
): string {
  const parts = ["aqua", "generate", "-i"];
  if (flags.global) parts.push("-g");
  parts.push(name);
  return parts.join(" ");
}

export type InstallTool = "aqua" | "mise" | "pnpm";

export const INSTALL_TOOLS: readonly InstallTool[] = ["aqua", "mise", "pnpm"];

/** `mise use [-g] aqua:<name>` */
export function miseUseCommand(
  name: string,
  flags: GenerateFlags = DEFAULT_GENERATE_FLAGS,
): string {
  return flags.global ? `mise use -g aqua:${name}` : `mise use aqua:${name}`;
}

/**
 * `pnpm add -D [<command>@]aqua:<name>`, or `-g` for a global install. pnpm accepts aqua tools only
 * as devDependencies (or globally).
 *
 * pnpm names the dependency after the name's last segment (cli/cli becomes "cli"), while the
 * binaries keep their own names (gh). So a package with one command named otherwise gets that
 * command as the dependency's alias: `gh@aqua:cli/cli`. Checked with pnpm 12.30.1, -D and -g.
 */
export function pnpmAddCommand(
  name: string,
  flags: GenerateFlags = DEFAULT_GENERATE_FLAGS,
  commands: readonly string[] = [],
): string {
  const command = commands.length === 1 ? commands[0] : undefined;
  const alias = command !== undefined && command !== name.split("/").at(-1) ? `${command}@` : "";
  return `pnpm add ${flags.global ? "-g" : "-D"} ${alias}aqua:${name}`;
}

/** Package types mise's aqua backend installs (it downloads published artifacts). */
const MISE_TYPES = new Set(["github_release", "github_content", "github_archive"]);

/**
 * Whether `tool` can install the package. Neither mise nor pnpm lists the aqua types it takes:
 * mise documents that `cargo`, `go_install` and `go_build` fail, pnpm only says so in its errors.
 * The rules come from those plus probes on 2026-12-27 (mise 2026.11.12, pnpm 12.30.1):
 * - pnpm: only `github_release`.
 * - mise: `github_release`, `github_content`, `github_archive`, and `http` when the package has a
 *   repo (without one mise can't list versions).
 * An unknown or missing type counts as unsupported, so no command is shown that may not work.
 */
export function canInstall(tool: InstallTool, pkg: Pick<Package, "type" | "repo">): boolean {
  switch (tool) {
    case "aqua":
      return true;
    case "pnpm":
      return pkg.type === "github_release";
    case "mise":
      if (pkg.type === "http") return pkg.repo !== null;
      return pkg.type !== null && MISE_TYPES.has(pkg.type);
  }
}

export function packageUrl(name: string): string {
  return `/packages/${name.split("/").map(encodeURIComponent).join("/")}`;
}
