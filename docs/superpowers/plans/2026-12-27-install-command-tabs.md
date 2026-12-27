# Install Command Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The detail page's "Add it to your project" block offers `aqua | mise | pnpm` tabs, remembers the visitor's tool, and shows a reason instead of a command when the tool can't install the package.

**Architecture:** Pure command builders and support rules live in `src/packages/commands.ts`. The tool choice is a second localStorage preference, sharing one small store helper with the existing generate flags. `GenerateCommand` becomes `InstallCommand`, built on FUNSTACK UI `Tabs` with a controlled `value`.

**Tech Stack:** React 19 + React Compiler, `@funstack/ui/tabs`, CSS Modules, Vitest (`unit` node project, `browser` Chromium project), Playwright E2E on the prod build.

**Spec:** `docs/superpowers/specs/2026-12-27-install-command-tabs-design.md`

## Global Constraints

- Commands: aqua `aqua generate -i [-g] [--detail] <name>` (unchanged); mise `mise use [-g] aqua:<name>`; pnpm `pnpm add -D aqua:<name>`, or `pnpm add -g aqua:<name>` with `-g`.
- `-g` is the existing persisted toggle, shared by all tabs. `--detail` shows only on the aqua tab.
- pnpm can install only `type === "github_release"`.
- mise can install `github_release`, `github_content`, `github_archive`, and `http` with a repo (`pkg.repo !== null`). Everything else, including `type === null`, is unsupported.
- Unsupported copy, verbatim: pnpm "pnpm's aqua: protocol installs only GitHub release packages."; mise "mise's aqua backend can't install this package." The mise line must not name the type.
- The tool choice has its own localStorage key, `aqua-finder:install-tool`. Default `aqua`.
- The search result's copy button is unchanged.
- Project rules: Grid over flex except inline icon+text, wrapping rows, and splits; no perf knobs; read `lane why <path>` before editing; record non-obvious findings with `lane note add`.

## Review Focus

1. A stored tool value that isn't `aqua`/`mise`/`pnpm` (old build, hand-edited) → the aqua tab, no crash. Pinned in Task 2.
2. localStorage throws (private mode) → tabs still switch for the session. Pinned in Task 2 through the shared helper's memory fallback.
3. A package whose `type` is `null` → both mise and pnpm show the unsupported line, never a command. Pinned in Task 1.
4. Keyboard: arrow keys move between tabs and the choice persists (automatic activation). Pinned in Task 3.
5. A tool chosen on one detail page is the open tab on the next package's page and after a reload. Pinned in Task 3 (E2E).

---

### Task 1: Command builders and support rules

**Files:**
- Modify: `src/packages/commands.ts`
- Test: `src/packages/commands.test.ts`

**Interfaces:**
- Produces:
  - `type InstallTool = "aqua" | "mise" | "pnpm"`
  - `const INSTALL_TOOLS: readonly InstallTool[]` = `["aqua", "mise", "pnpm"]`
  - `miseUseCommand(name: string, flags?: GenerateFlags): string`
  - `pnpmAddCommand(name: string, flags?: GenerateFlags): string`
  - `canInstall(tool: InstallTool, pkg: Pick<Package, "type" | "repo">): boolean`. aqua is always true.

- [ ] **Step 1: Write the failing tests** in `commands.test.ts`

```ts
test("mise use", () => {
  expect(miseUseCommand("BurntSushi/ripgrep")).toBe("mise use aqua:BurntSushi/ripgrep");
  expect(miseUseCommand("kubernetes/kubernetes/kubectl", { global: true, detail: true }))
    .toBe("mise use -g aqua:kubernetes/kubernetes/kubectl");
});
test("pnpm add: -D by default, -g when global", () => {
  expect(pnpmAddCommand("cli/cli")).toBe("pnpm add -D aqua:cli/cli");
  expect(pnpmAddCommand("cli/cli", { global: true, detail: true })).toBe("pnpm add -g aqua:cli/cli");
});
const repo = { owner: "o", name: "r" };
test.each([
  // [type, repo, mise, pnpm]
  ["github_release", repo, true, true],
  ["github_content", repo, true, false],
  ["github_archive", repo, true, false],
  ["http", repo, true, false],
  ["http", null, false, false],
  ["go_install", repo, false, false],
  ["go_build", repo, false, false],
  ["cargo", null, false, false],
  [null, repo, false, false],
  ["something_new", repo, false, false],
] as const)("canInstall %s (repo %o): mise %s, pnpm %s", (type, r, mise, pnpm) => {
  const pkg = { type, repo: r };
  expect(canInstall("aqua", pkg)).toBe(true);
  expect(canInstall("mise", pkg)).toBe(mise);
  expect(canInstall("pnpm", pkg)).toBe(pnpm);
});
```

- [ ] **Step 2: Run** `pnpm vitest run --project unit src/packages/commands.test.ts`. Expected: FAIL with missing exports.
- [ ] **Step 3: Implement** the Interfaces above. The `--detail` flag is ignored by mise and pnpm. Add a doc comment on `canInstall` that cites the spec's table: mise docs plus probes on 2026-12-27 against mise 2026.11.12 and pnpm 12.30.1.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(commands): mise and pnpm install commands and which packages they can install`

### Task 2: Persisted tool choice

**Files:**
- Create: `src/packages/storedPreference.ts`, `src/packages/installTool.ts`, `src/packages/installTool.test.ts`
- Modify: `src/packages/generateFlags.ts` (use the helper; public API unchanged)

**Interfaces:**
- Consumes: `InstallTool`, `INSTALL_TOOLS` (Task 1).
- Produces:
  - `storedPreference<T>(key: string, parse: (raw: string | null) => T, fallback: T): () => [T, (raw: string) => void]`. This is a factory returning a hook. It carries today's `generateFlags.ts` store as is: a cached snapshot per raw string, the `storage` event, and the `memoryRaw` fallback. The setter takes the raw string to store.
  - `INSTALL_TOOL_KEY = "aqua-finder:install-tool"`
  - `parseInstallTool(raw: string | null): InstallTool`. The raw value is the bare tool name (not JSON). Anything else gives `"aqua"`.
  - `useInstallTool(): [InstallTool, (next: InstallTool) => void]`
  - `useGenerateFlags()` keeps its current signature. It stores `JSON.stringify(next)`.

- [ ] **Step 1: Write the failing tests** in `installTool.test.ts` (unit project)

```ts
test("missing or unknown values fall back to aqua", () => {
  expect(parseInstallTool(null)).toBe("aqua");
  expect(parseInstallTool("")).toBe("aqua");
  expect(parseInstallTool('"mise"')).toBe("aqua");
  expect(parseInstallTool("npm")).toBe("aqua");
});
test("each tool round-trips", () => {
  for (const t of INSTALL_TOOLS) expect(parseInstallTool(t)).toBe(t);
});
```

- [ ] **Step 2: Run** `pnpm vitest run --project unit src/packages/installTool.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `storedPreference`, then `installTool.ts`. Rewrite `generateFlags.ts` on the helper, keeping `GENERATE_FLAGS_KEY` and `parseGenerateFlags` exports.
- [ ] **Step 4: Run** `pnpm vitest run src/packages src/components/GenerateCommand.test.tsx`. Expected: PASS. The existing flag tests must stay green.
- [ ] **Step 5: Commit** `feat(packages): remember the chosen install tool`

### Task 3: `InstallCommand` with tabs on the detail page

**Files:**
- Rename: `src/components/GenerateCommand.{tsx,module.css,test.tsx}` → `src/components/InstallCommand.{tsx,module.css,test.tsx}` (`git mv`)
- Modify: `src/pages/PackagePage.tsx` (`<InstallCommand pkg={pkg} />`)
- Test: `src/components/InstallCommand.test.tsx`, `e2e/copy.spec.ts`

**Interfaces:**
- Consumes: Task 1 builders and `canInstall`; Task 2 `useInstallTool`, `useGenerateFlags`, `INSTALL_TOOL_KEY`.
- Produces: `InstallCommand({ pkg }: { pkg: Pick<Package, "name" | "type" | "repo"> })`.

**Markup decisions:**
- `Tabs.Root value={tool} valueChangeAction={(v) => setTool(v)}`.
- `Tabs.List aria-label="Install with"`, with one `Tabs.Tab` per `INSTALL_TOOLS` entry, labelled `aqua`, `mise`, `pnpm`.
- No `Tabs.Indicator`; style `[data-selected]` with an underline instead.
- Only the selected `Tabs.Panel` is mounted.
- A supported panel holds the toggles row and the dark block. The `--detail` checkbox appears only for aqua. Pass `tabIndex={-1}` because the panel starts with a checkbox.
- An unsupported panel holds only the Global Constraints sentence, in a `<p>`. It keeps the default `tabIndex`.
- Copy button names: `Copy aqua generate command for ${name}` (unchanged), `Copy mise use command for ${name}`, `Copy pnpm add command for ${name}`.

- [ ] **Step 1: Write the failing browser tests.**
  - Keep the existing four-flag table and the `$` prompt test, rendering `<InstallCommand pkg={testPackage("cli/cli")} />`.
  - Reset both `GENERATE_FLAGS_KEY` and `INSTALL_TOOL_KEY` in `beforeEach`.
  - Add these tests:
  - `"mise and pnpm tabs show and copy their command; -g carries over, --detail is aqua only"`:
    - Tick `-g` on aqua.
    - Click the `mise` tab: the text `mise use -g aqua:cli/cli` is visible, and there is no checkbox named `/--detail/`.
    - Copy and read the clipboard.
    - Click `pnpm`: the clipboard gets `pnpm add -g aqua:cli/cli`.
  - `"the chosen tab is stored and opens first on the next render"`:
    - Click `mise` → `localStorage.getItem(INSTALL_TOOL_KEY) === "mise"`.
    - Unmount, render again → the tab `mise` has `aria-selected="true"`.
  - `"arrow keys switch tabs and persist the choice"`:
    - Focus the `aqua` tab and press ArrowRight → the `mise` tab is selected and `"mise"` is stored.
  - `"unsupported tools show the reason instead of a command"`:
    - `testPackage("crates.io/bat", { type: "cargo" })`: the mise tab shows `mise's aqua backend can't install this package.` and has no button named `/^Copy mise/`; the pnpm tab shows the pnpm sentence.
    - `testPackage("1password/cli", { type: "http", repo: null })`: mise shows the same unsupported line.
    - `testPackage("hashicorp/vault", { type: "http", repo: { owner: "hashicorp", name: "vault" } })`: mise shows `mise use aqua:hashicorp/vault`.
- [ ] **Step 2: Run** `pnpm vitest run --project browser src/components/InstallCommand.test.tsx`. Expected: FAIL. The new tests find no tabs.
- [ ] **Step 3: Implement** the component, the CSS (tab row as a grid with `grid-auto-flow: column; justify-content: start`), and the PackagePage swap. Read `node_modules/@funstack/ui/dist/docs/components/tabs.md` for the API.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Add an E2E test** to `e2e/copy.spec.ts`: `"the chosen tool opens first on other detail pages and after reload"`.
  - On `/packages/BurntSushi/ripgrep`, click the `mise` tab and expect `mise use aqua:BurntSushi/ripgrep`.
  - Go to `/packages/hashicorp/vault` and expect the `mise` tab selected with `mise use aqua:hashicorp/vault`.
  - Reload, and the same holds.
  - Go to `/packages/goss-org/goss/dgoss` and click `pnpm`: the pnpm unsupported sentence is visible.
  - Then the Home search result for ripgrep still copies `aqua generate -i BurntSushi/ripgrep`.
- [ ] **Step 6: Run** `pnpm build && pnpm test:e2e e2e/copy.spec.ts e2e/package.spec.ts`. Expected: PASS. Stop any own `vite preview` in this lane first.
- [ ] **Step 7: Full gate:** `pnpm fmt --check && pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e && lane check`. Expected: all clean.
- [ ] **Step 8: Lane note** on `src/packages/commands.ts` `-a 'function canInstall'`. It records that neither tool documents a full type list, that mise's `ls-remote` succeeding does not mean install works (cargo/go fail at install), and the probe versions.
- [ ] **Step 9: Commit** `feat(package): aqua, mise and pnpm install tabs on the detail page`
