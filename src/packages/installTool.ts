import { INSTALL_TOOLS, type InstallTool } from "./commands.ts";
import { storedPreference } from "./storedPreference.ts";

export const INSTALL_TOOL_KEY = "aqua-finder:install-tool";

/** The stored value is the bare tool name; anything else (or nothing) means aqua. */
export function parseInstallTool(raw: string | null): InstallTool {
  return INSTALL_TOOLS.find((tool) => tool === raw) ?? "aqua";
}

const usePreference = storedPreference(INSTALL_TOOL_KEY, parseInstallTool, "aqua");

/** The tool whose install command the detail page shows first, persisted in localStorage. */
export function useInstallTool(): [InstallTool, (next: InstallTool) => void] {
  return usePreference();
}
