/** The aqua-registry ref to browse. Switching to a release tag only needs a change here. */
export const REGISTRY_REF = "main";

export function registryUrl(ref: string = REGISTRY_REF): string {
  return `https://raw.githubusercontent.com/aquaproj/aqua-registry/${ref}/registry.yaml`;
}

/**
 * The raw text of the package's own definition file, for loading one package without the whole
 * registry. Each segment is escaped, so a name with `#` (some go_install names) stays a path.
 */
export function packageFileUrl(name: string, ref: string = REGISTRY_REF): string {
  const path = name.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/aquaproj/aqua-registry/${ref}/pkgs/${path}/registry.yaml`;
}

/** The package's own definition file in aqua-registry, on GitHub. */
export function registryFileUrl(name: string, ref: string = REGISTRY_REF): string {
  return `https://github.com/aquaproj/aqua-registry/blob/${ref}/pkgs/${name}/registry.yaml`;
}

/** How to add a package to aqua-registry; shown when a search finds nothing. */
export const REGISTRY_CONTRIBUTING_URL =
  "https://aquaproj.github.io/docs/products/aqua-registry/contributing/";

/** This site's own source repository. */
export const SOURCE_REPO_URL = "https://github.com/yudai-nkt/aqua-finder";

/** Where visitors can ask questions about the site, including privacy. */
export const ISSUES_URL = "https://github.com/yudai-nkt/aqua-finder/issues";
