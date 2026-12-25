export type Package = {
  /** aqua package name: `name` if present, else `repo_owner/repo_name`. */
  name: string;
  /** Trimmed description, or null. */
  description: string | null;
  repo: { owner: string; name: string } | null;
  /**
   * The newest version's install type (`github_release`, `http`, ...): an override can change it.
   * The name fallback (go_install's `path`) still reads the top level, as aqua's GetName does.
   */
  type: string | null;
  /** `aliases[].name` */
  aliases: string[];
  /**
   * Command names across all versions, for search: `files[].name`, else `[repo_name]`, else the
   * last segment of `name`.
   */
  commands: string[];
  /**
   * Commands the newest version installs: its `files[].name` (on any OS), else aqua's default
   * command (the last segment of `name`, or `repo_name`).
   */
  latestCommands: string[];
  searchWords: string[];
  /** The newest version's `supported_envs`; null means all environments. */
  supportedEnvs: string[] | null;
  /** How aqua verifies the newest version's download, in `VERIFICATION_METHODS` order. */
  verification: VerificationMethod[];
  link: string | null;
};

/** Verification aqua can apply to a download, in display order. */
export const VERIFICATION_METHODS = [
  "checksum",
  "cosign",
  "slsa_provenance",
  "github_artifact_attestations",
  "minisign",
] as const;

export type VerificationMethod = (typeof VERIFICATION_METHODS)[number];
