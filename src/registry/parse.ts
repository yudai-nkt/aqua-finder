import { load } from "js-yaml";
import { newestSettings } from "./latest.ts";
import type { Package, VerificationMethod } from "./types.ts";

type FilesHolder = { files?: { name: string }[]; overrides?: FilesHolder[] };

/** A verification block; `enabled` absent means aqua's per-method default. */
type Verifier = { enabled?: boolean; [key: string]: unknown } | null | undefined;

type Verification = {
  checksum?: Verifier & {
    cosign?: Verifier;
    minisign?: Verifier;
    github_artifact_attestations?: Verifier;
  };
  cosign?: Verifier;
  slsa_provenance?: Verifier;
  github_artifact_attestations?: Verifier;
  minisign?: Verifier;
};

type RawEntry = FilesHolder &
  Verification & {
    name?: string;
    repo_owner?: string;
    repo_name?: string;
    description?: string;
    type?: string;
    aliases?: { name: string }[];
    version_constraint?: string;
    version_overrides?: (FilesHolder & Record<string, unknown> & { version_constraint?: string })[];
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
  const newest = newestSettings(raw);
  return {
    name,
    description: raw.description?.trim() || null,
    repo,
    type: newest.type ?? null,
    aliases: raw.aliases?.map((a) => a.name) ?? [],
    commands,
    latestCommands: newestCommands(newest, raw.name),
    searchWords: raw.search_words ?? [],
    supportedEnvs: newest.supported_envs ?? null,
    verification: verificationOf(newest),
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

/**
 * What one version installs, on any OS: its `files` (aqua's GetFiles: an empty list counts as
 * none, so the default command) plus those its per-OS `overrides` set.
 */
function newestCommands(s: RawEntry, rawName: string | undefined): string[] {
  const names = new Set<string>();
  if (s.files?.length) s.files.forEach((f) => names.add(f.name));
  else names.add(defaultCommand(s, rawName));
  s.overrides?.forEach((o) => o.files?.forEach((f) => names.add(f.name)));
  return [...names];
}

/** aqua's defaultCmdName (package_info.go). */
function defaultCommand(s: RawEntry, rawName: string | undefined): string {
  const lastSegment = (x: string) => x.split("/").at(-1)!;
  if (s.repo_owner && s.repo_name) return rawName ? lastSegment(rawName) : s.repo_name;
  if (s.type === "go_install" && s.path) return lastSegment(s.path);
  return lastSegment(rawName ?? s.path ?? "");
}

/** Each method with aqua's GetEnabled defaults (checksum.go, cosign.go, …); one on the checksum file counts too. */
function verificationOf(s: Verification): VerificationMethod[] {
  const on = (v: Verifier, byDefault: (v: NonNullable<Verifier>) => boolean) =>
    v != null && (typeof v.enabled === "boolean" ? v.enabled : byDefault(v));
  const always = () => true;
  const checksum = on(s.checksum, always);
  const nested = (key: "cosign" | "minisign" | "github_artifact_attestations") =>
    checksum ? s.checksum?.[key] : undefined;
  const cosignDefault = (v: NonNullable<Verifier>) =>
    (Array.isArray(v["opts"]) && v["opts"].length > 0) ||
    ["signature", "certificate", "key", "bundle"].some((k) => v[k] != null);
  const methods: [VerificationMethod, boolean][] = [
    ["checksum", checksum],
    ["cosign", on(s.cosign, cosignDefault) || on(nested("cosign"), cosignDefault)],
    [
      "slsa_provenance",
      on(s.slsa_provenance, (v) => typeof v["type"] === "string" && v["type"] !== ""),
    ],
    [
      "github_artifact_attestations",
      on(s.github_artifact_attestations, always) ||
        on(nested("github_artifact_attestations"), always),
    ],
    ["minisign", on(s.minisign, always) || on(nested("minisign"), always)],
  ];
  return methods.filter(([, enabled]) => enabled).map(([method]) => method);
}
