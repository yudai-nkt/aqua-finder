export type Package = {
  /** aqua package name: `name` if present, else `repo_owner/repo_name`. */
  name: string;
  /** Trimmed description, or null. */
  description: string | null;
  repo: { owner: string; name: string } | null;
  /** Top-level install type (`github_release`, `http`, ...). */
  type: string | null;
  /** `aliases[].name` */
  aliases: string[];
  /** Command names: `files[].name`, else `[repo_name]`, else the last segment of `name`. */
  commands: string[];
  searchWords: string[];
  /** Top-level `supported_envs`; null means all environments. */
  supportedEnvs: string[] | null;
  link: string | null;
};
