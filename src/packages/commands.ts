export function aquaGenerateCommand(name: string): string {
  return `aqua g -i ${name}`;
}

/** The aqua.yaml `packages` line. The version is omitted because it is unknown without GitHub API. */
export function aquaYamlLine(name: string): string {
  return `- name: ${name}`;
}

export function packageUrl(name: string): string {
  return `/packages/${name.split("/").map(encodeURIComponent).join("/")}`;
}
