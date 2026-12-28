/** The aqua-registry ref to browse. Switching to a release tag only needs a change here. */
export const REGISTRY_REF = "main";

export function registryUrl(ref: string = REGISTRY_REF): string {
  return `https://raw.githubusercontent.com/aquaproj/aqua-registry/${ref}/registry.yaml`;
}

/**
 * The package's directory under aqua-registry's pkgs/, as segments. aqua-registry stores a name
 * with `#` (some go_install names, e.g. `_go/sigsum.org/sigsum-go#cmd/sigsum-key`) under `/`.
 */
export function packageDirSegments(name: string): string[] {
  return name.replaceAll("#", "/").split("/");
}

/**
 * The raw text of the package's own definition file, for loading one package without the whole
 * registry. Each segment is escaped, so a `?` stays in the path. It does not guard against `..`
 * segments; see `loadPackageFile`.
 */
export function packageFileUrl(name: string, ref: string = REGISTRY_REF): string {
  return rawPkgsUrl(name, ref, "registry.yaml");
}

/**
 * The raw text of the package's pkg.yaml: the versions aqua-registry's CI installs, newest first.
 * Like `packageFileUrl`, it does not guard against `..` segments.
 */
export function pkgYamlUrl(name: string, ref: string = REGISTRY_REF): string {
  return rawPkgsUrl(name, ref, "pkg.yaml");
}

function rawPkgsUrl(name: string, ref: string, file: string): string {
  const path = packageDirSegments(name).map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/aquaproj/aqua-registry/${ref}/pkgs/${path}/${file}`;
}

/** The package's own definition file in aqua-registry, on GitHub. */
export function registryFileUrl(name: string, ref: string = REGISTRY_REF): string {
  return `https://github.com/aquaproj/aqua-registry/blob/${ref}/pkgs/${packageDirSegments(name).join("/")}/registry.yaml`;
}

/** How to add a package to aqua-registry; shown when a search finds nothing. */
export const REGISTRY_CONTRIBUTING_URL =
  "https://aquaproj.github.io/docs/products/aqua-registry/contributing/";

/** This site's own source repository. */
export const SOURCE_REPO_URL = "https://github.com/yudai-nkt/aqua-finder";

/** This site's license text, on GitHub. */
export const LICENSE_URL = `${SOURCE_REPO_URL}/blob/main/LICENSE.md`;

/** Where visitors can ask questions about the site, including privacy. */
export const ISSUES_URL = "https://github.com/yudai-nkt/aqua-finder/issues";
