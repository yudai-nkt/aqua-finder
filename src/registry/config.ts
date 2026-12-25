/** The aqua-registry ref to browse. Switching to a release tag only needs a change here. */
export const REGISTRY_REF = "main";

export function registryUrl(ref: string = REGISTRY_REF): string {
  return `https://raw.githubusercontent.com/aquaproj/aqua-registry/${ref}/registry.yaml`;
}

/** The package's own definition file in aqua-registry, on GitHub. */
export function registryFileUrl(name: string, ref: string = REGISTRY_REF): string {
  return `https://github.com/aquaproj/aqua-registry/blob/${ref}/pkgs/${name}/registry.yaml`;
}
