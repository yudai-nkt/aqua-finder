# Install command tabs (aqua / mise / pnpm) — short design

> Update 2026-12-27: `--detail` was dropped. One "Install globally" switch above the tool tabs sets `-g` for every tool, and the section is titled "Install".

## Intent

People who manage CLIs with mise or pnpm rather than aqua should be able to use Aqua Finder too.
The detail page's "Add it to your project" block shows only `aqua generate` today; a mise user
has to translate it. Show the command for the tool the visitor actually uses.

## Goals

- Tabs `aqua | mise | pnpm` in the detail page's "Add it to your project" block.
- The last chosen tab is remembered in localStorage and opens first on every detail page.
- Commands:
  - aqua: `aqua generate -i [-g] [--detail] <name>` (unchanged)
  - mise: `mise use [-g] aqua:<name>`
  - pnpm: `pnpm add -D aqua:<name>`, or `pnpm add -g aqua:<name>` with `-g`
- The existing `-g` toggle (already persisted) is shared by all three tabs. `--detail` shows only
  on the aqua tab.
- When the tool cannot install the package, the tab shows a one-line reason instead of a command
  and copy button.

## Non-goals

- The search result's copy button (undecided; stays `aqua generate`).
- Version-pinned commands, `pnx` one-off runs.
- Suggesting mise's other backends (`cargo:`, `go:`) for packages the aqua backend rejects.
- A note about mise's bundled registry snapshot lagging behind aqua-registry.

## Anti-goals

- Showing a command that cannot work for the package.

## Which packages each tool can install

Neither tool lists supported types completely; the rules below combine the docs with probes
(2026-12-27, mise 2026.11.12, pnpm 12.30.1). The key is `Package.type` (the newest version's
install type), which the app already parses.

| aqua `type`                         | mise                                   | pnpm                                             |
| ----------------------------------- | -------------------------------------- | ------------------------------------------------ |
| `github_release`                    | yes                                    | yes (also with `version_prefix`)                 |
| `github_content`, `github_archive`  | yes                                    | no: "tools of type … are not supported"          |
| `http`                              | only with a GitHub repo (lists versions) | no: needs an exact version, which we don't give |
| `go_install`, `go_build`, `cargo`   | no: documented and probed              | no: "tools of type … are not supported"          |

- mise docs (https://mise.jdx.dev/dev-tools/backends/aqua.html): "A recipe that builds from
  source instead (type `cargo`, `go_install` or `go_build`) fails with an error".
- pnpm documents no type list; the rule comes from its error messages.
- Names starting with `_go/` (e.g. `_go/sigsum.org/sigsum-go#cmd/sigsum-key`) are `go_install`
  and so are already excluded for both.
- Multi-segment names work in both (`kubernetes/kubernetes/kubectl`; pnpm names the dependency
  after the last segment).

## Approaches considered

- **A. Tabs with a remembered choice (picked).** One command visible, page stays short; the
  remembered tool can later drive the search result's copy button.
- B. Three stacked rows. Everything visible at once, but the detail page grows and there is no
  per-visitor choice.

## Calls I made (correctable)

- The tab choice gets its own localStorage key, separate from the generate flags.
- The pnpm unsupported message says what pnpm accepts, e.g. "pnpm's aqua: protocol installs
  only GitHub release packages."
- The mise unsupported message does not name the package's type: the detail page already shows
  it (user decision).

## Left to the builder

- Tab widget markup and keyboard behaviour (follow the WAI-ARIA tabs pattern or a radio group).
- Exact copy wording, styling.
