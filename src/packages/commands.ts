export type GenerateFlags = { global: boolean; detail: boolean };

export const DEFAULT_GENERATE_FLAGS: GenerateFlags = { global: false, detail: false };

/** `aqua generate -i [-g] [--detail] <name>` */
export function aquaGenerateCommand(
  name: string,
  flags: GenerateFlags = DEFAULT_GENERATE_FLAGS,
): string {
  const parts = ["aqua", "generate", "-i"];
  if (flags.global) parts.push("-g");
  if (flags.detail) parts.push("--detail");
  parts.push(name);
  return parts.join(" ");
}

export function packageUrl(name: string): string {
  return `/packages/${name.split("/").map(encodeURIComponent).join("/")}`;
}
