export type Os = "darwin" | "linux" | "windows";
export type Arch = "amd64" | "arm64";

const OSES: readonly Os[] = ["darwin", "linux", "windows"];
const ARCHES: readonly Arch[] = ["amd64", "arm64"];

const isOs = (s: string): s is Os => (OSES as readonly string[]).includes(s);
const isArch = (s: string): s is Arch => (ARCHES as readonly string[]).includes(s);

/**
 * Expands aqua's `supported_envs` into the supported OSes and their arches.
 * Each entry is an OS (every arch), an arch (that arch on every OS) or an `os/arch` pair.
 * `null` (the field is absent) means everything.
 */
export function supportedPlatforms(envs: string[] | null): { os: Os; arches: Arch[] }[] {
  const supported = new Set<string>();
  const add = (os: Os, arch: Arch) => supported.add(`${os}/${arch}`);
  for (const env of envs ?? ["all"]) {
    const [a, b] = env.split("/");
    if (env === "all") OSES.forEach((os) => ARCHES.forEach((arch) => add(os, arch)));
    else if (b !== undefined && a !== undefined && isOs(a) && isArch(b)) add(a, b);
    else if (a !== undefined && isOs(a)) ARCHES.forEach((arch) => add(a, arch));
    else if (a !== undefined && isArch(a)) OSES.forEach((os) => add(os, a));
  }
  return OSES.map((os) => ({
    os,
    arches: ARCHES.filter((arch) => supported.has(`${os}/${arch}`)),
  })).filter((p) => p.arches.length > 0);
}

export const ALL_OSES = OSES;
export const ALL_ARCHES = ARCHES;

/** Whether `supported_envs` covers one OS/arch combination. */
export function isSupported(envs: string[] | null, os: Os, arch: Arch): boolean {
  return supportedPlatforms(envs).some((p) => p.os === os && p.arches.includes(arch));
}
