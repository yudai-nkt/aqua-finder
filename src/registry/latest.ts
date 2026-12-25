/**
 * The settings aqua uses for a package's newest versions, from the registry entry alone.
 *
 * aqua (pkg/config/registry/version_override.go, SetVersion) picks, for one version: the top
 * level if it has no `version_constraint` or it matches, else the first `version_overrides` entry
 * whose constraint matches, else the top level. A matching override replaces each field it sets
 * as a whole (package_info.go, overrideVersion); a changed `type` first drops the fields that type
 * cannot use (resetByPkgType).
 *
 * Without the GitHub API there is no version to test, so each constraint is evaluated for a
 * version newer than any bound in it: `semver(">= x")` matches, `semver("<= x")` and
 * `Version == "x"` do not. Tests on the tag's text (`startsWith`, `contains`, `matches`) are
 * unknown, and an unknown override is skipped: in aqua-registry they single out nightly, preview
 * or differently tagged releases, not the newest regular one.
 *
 * `version_prefix` is not considered: aqua skips an override (or the top level) whose prefix the
 * tag does not start with, which needs a real tag. A prefix only rules a candidate out, so it would
 * change the result only if the newest tag lacked the prefix of the settings picked here, and then
 * aqua could not install that version from them either (75 entries set a prefix, 2026-12-25).
 */

/** Whether a constraint matches a version newer than any it names; null when that can't be told. */
export function matchesNewestVersion(constraint: string | undefined): boolean | null {
  if (constraint === undefined) return true;
  const tokens = tokenize(constraint);
  if (!tokens) return null;
  let pos = 0;
  type V = boolean | null;
  const or = (): V => {
    let v = and();
    while (tokens[pos] === "or") {
      pos++;
      const r = and();
      v = v === true || r === true ? true : v === false && r === false ? false : null;
    }
    return v;
  };
  const and = (): V => {
    let v = unary();
    while (tokens[pos] === "and") {
      pos++;
      const r = unary();
      v = v === false || r === false ? false : v === true && r === true ? true : null;
    }
    return v;
  };
  const unary = (): V => {
    const t = tokens[pos++];
    if (t === "not") {
      const v = unary();
      return v === null ? null : !v;
    }
    if (t === "(") {
      const v = or();
      if (tokens[pos++] !== ")") throw new SyntaxError("unbalanced parentheses");
      return v;
    }
    if (t === true || t === false || t === null) return t;
    throw new SyntaxError("unexpected token");
  };
  try {
    const value = or();
    return pos === tokens.length ? value : null;
  } catch {
    return null;
  }
}

type Token = boolean | null | "and" | "or" | "not" | "(" | ")";

const TOKEN = new RegExp(
  [
    // 1: semver("…") or semverWithVersion("…", trimPrefix(Version, "…"))
    String.raw`semver(?:WithVersion)?\(\s*"([^"]*)"(?:\s*,\s*(?:[^()]|\([^()]*\))*)?\)`,
    // 2: an exact version, never the newest
    String.raw`((?:Version|SemVer)\s*(?:==\s*"[^"]*"|in\s*\[[^\]]*\]))`,
    // 3: a test on the tag's text, unknown
    String.raw`((?:Version|SemVer)\s*(?:startsWith|endsWith|contains|matches)\s*"[^"]*")`,
    String.raw`(true|false)\b`,
    String.raw`(&&|\band\b)`,
    String.raw`(\|\||\bor\b)`,
    String.raw`(!(?!=)|\bnot\b)`,
    String.raw`([()])`,
  ]
    .map((p) => `\\s*(?:${p})`)
    .join("|"),
  "y",
);

function tokenize(s: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    if (/^\s*$/.test(s.slice(i))) break;
    TOKEN.lastIndex = i;
    const m = TOKEN.exec(s);
    if (!m) return null;
    i = TOKEN.lastIndex;
    if (m[1] !== undefined) tokens.push(m[1].split(",").every((c) => /^\s*(?:>|!=)/.test(c)));
    else if (m[2]) tokens.push(false);
    else if (m[3]) tokens.push(null);
    else if (m[4]) tokens.push(m[4] === "true");
    else if (m[5]) tokens.push("and");
    else if (m[6]) tokens.push("or");
    else if (m[7]) tokens.push("not");
    else tokens.push(m[8] as "(" | ")");
  }
  return tokens;
}

type Settings = Record<string, unknown> & {
  version_constraint?: string;
  version_overrides?: (Record<string, unknown> & { version_constraint?: string })[];
};

/** Fields aqua's resetByPkgType drops (among those this app reads) when an override changes type. */
const DROPPED_BY_TYPE: Record<string, readonly string[]> = {
  go_install: ["cosign", "slsa_provenance", "minisign", "github_artifact_attestations"],
  go_build: ["cosign", "slsa_provenance", "minisign", "github_artifact_attestations"],
  cargo: ["cosign", "slsa_provenance", "minisign", "github_artifact_attestations"],
  forgejo_release: ["slsa_provenance", "github_artifact_attestations"],
  gitea_release: ["slsa_provenance", "github_artifact_attestations"],
  gitlab_release: ["slsa_provenance", "github_artifact_attestations"],
};

/**
 * Override fields aqua holds as plain strings (overrideVersion's `!= ""` checks), so "" means
 * "not set". Pointer fields (version_prefix, version_filter, error_message, ...) take "" as a value.
 */
const PLAIN_STRING_FIELDS: ReadonlySet<string> = new Set([
  "type",
  "repo_owner",
  "repo_name",
  "host",
  "asset",
  "crate",
  "path",
  "format",
  "url",
  "version_source",
  "windows_ext",
]);

/** The entry's top level overlaid by the override that applies to its newest versions. */
export function newestSettings<T extends Settings>(entry: T): T {
  // aqua's SetVersion returns the top level as-is when version_constraint is "" (Go's zero value,
  // so absent and empty are the same), without looking at the overrides.
  if (!entry.version_constraint || matchesNewestVersion(entry.version_constraint)) {
    return entry;
  }
  const override = entry.version_overrides?.find(
    (o) => matchesNewestVersion(o.version_constraint) === true,
  );
  if (!override) return entry;
  const merged: Settings = { ...entry };
  if (typeof override["type"] === "string" && override["type"] !== "") {
    for (const field of DROPPED_BY_TYPE[override["type"]] ?? []) delete merged[field];
  }
  for (const [field, value] of Object.entries(override)) {
    // A field the override leaves out (or sets to null) is inherited, as with aqua's nil checks;
    // so is "" in a plain string field (aqua's `if child.X != ""`).
    if (value === null || value === undefined) continue;
    if (value === "" && PLAIN_STRING_FIELDS.has(field)) continue;
    merged[field] = value;
  }
  return merged as T;
}
