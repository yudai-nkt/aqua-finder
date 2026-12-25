import { load } from "js-yaml";
import type { Package } from "./types.ts";

type FilesHolder = { files?: { name: string }[]; overrides?: FilesHolder[] };

type RawEntry = FilesHolder & {
  name?: string;
  repo_owner?: string;
  repo_name?: string;
  description?: string;
  type?: string;
  aliases?: { name: string }[];
  version_overrides?: FilesHolder[];
  search_words?: string[];
  supported_envs?: string[];
  link?: string;
  path?: string;
};

/**
 * Parses one entry produced by `splitEntries`. The entry text is an indented
 * one-element YAML sequence, so it is parsed as-is (no de-indenting: comment
 * lines at 2-space indent would break that).
 */
export function parseEntry(entryText: string): Package {
  const parsed = load(entryText);
  if (
    !Array.isArray(parsed) ||
    parsed.length !== 1 ||
    typeof parsed[0] !== "object" ||
    parsed[0] === null
  ) {
    throw new Error("registry entry is not a one-element sequence of a mapping");
  }
  const raw = parsed[0] as RawEntry;
  const repo =
    raw.repo_owner && raw.repo_name ? { owner: raw.repo_owner, name: raw.repo_name } : null;
  // Same fallback order as aqua: name, then repo_owner/repo_name, then go_install's path.
  const name =
    raw.name ??
    (repo ? `${repo.owner}/${repo.name}` : raw.type === "go_install" ? raw.path : undefined);
  if (!name) throw new Error("registry entry has no name, repo_owner/repo_name or go_install path");
  const commands = collectCommands(raw);
  if (commands.length === 0) commands.push(repo?.name ?? name.split("/").at(-1)!);
  return {
    name,
    description: raw.description?.trim() || null,
    repo,
    type: raw.type ?? null,
    aliases: raw.aliases?.map((a) => a.name) ?? [],
    commands,
    searchWords: raw.search_words ?? [],
    supportedEnvs: raw.supported_envs ?? null,
    link: raw.link ?? null,
  };
}

/** Command names from `files`, `overrides[].files` and `version_overrides[]` (and their overrides), in order. */
function collectCommands(raw: RawEntry): string[] {
  const names = new Set<string>();
  const visit = (h: FilesHolder | undefined) => {
    if (!h) return;
    h.files?.forEach((f) => names.add(f.name));
    h.overrides?.forEach(visit);
  };
  visit(raw);
  raw.version_overrides?.forEach(visit);
  return [...names];
}
