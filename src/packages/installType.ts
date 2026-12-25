import type { IconName } from "../components/Icon.tsx";

const INSTALL_TYPES: Record<string, { label: string; icon: IconName }> = {
  github_release: { label: "GitHub Release", icon: "tag" },
  github_content: { label: "File in a GitHub repo", icon: "fileCode" },
  github_archive: { label: "GitHub archive", icon: "archive" },
  http: { label: "HTTP download", icon: "download" },
  go_install: { label: "go install", icon: "terminal" },
  go_build: { label: "Go build", icon: "hammer" },
  cargo: { label: "cargo install", icon: "box" },
};

/** A friendly label and icon for an aqua package type. */
export function installTypeInfo(type: string | null): { label: string; icon: IconName } {
  if (type === null) return { label: "Unknown", icon: "box" };
  return INSTALL_TYPES[type] ?? { label: type, icon: "box" };
}
