# aqua-explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first deployable version of aqua-explorer: a client-only
SPA with fuzzy search, a detail page per package, and random discovery over
the live aqua-registry.

**Architecture:** `@funstack/static` renders a static shell (Root + App
server components). `@funstack/router` routes on the client. A client-side
`RegistryProvider` streams `registry.yaml`, splits it into per-package
entries, parses each entry with `js-yaml`, and appends each package to React
state in `startTransition`, yielding to the browser between entries. Pages
read from that provider. Search runs in render via `useDeferredValue`.

**Tech Stack:** React 19.3, Vite 8, `@funstack/static`, `@funstack/router`,
`@funstack/ui`, TypeScript 7, `js-yaml`, `@leeoniya/ufuzzy`, Geist / Geist Mono (Fontsource), Vitest, CSS Modules,
oxlint/oxfmt, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-25-aqua-explorer-design.md`

## Global Constraints

- No server, no build-time registry data, no Web Workers.
- No hard-coded debounce, throttle, batch-size or chunk-size values anywhere.
- Registry URL: `https://raw.githubusercontent.com/aquaproj/aqua-registry/<ref>/registry.yaml`, ref `main`, defined in exactly one place.
- Package name = `name` if present, else `${repo_owner}/${repo_name}`.
- Never say "not in aqua" before the registry has fully loaded.
- Search input is a native `<input type="search">`, not `@funstack/ui`'s `TextField`, which is for self-saving fields.
- `@funstack/ui`: import from subpaths, use action props (no `onClick` on its parts), and set `optimizeDeps: { exclude: ["@funstack/ui"] }` (required under FUNSTACK Static).
- Root component renders `{children}` as the only child of `<body>`.
- Commit docs in English. Branch: `feat/first-release` off `docs/aqua-explorer-design`.

## Review Focus

1. **Stream chunk boundaries** fall anywhere, including mid-line, mid-`  - ` marker, or mid-UTF-8 sequence. Entries must still be identical (Task 2 tests feed 1-byte chunks containing non-ASCII text).
2. **Irregular entries.** Some entries start with `  - name:` or `  - repo_owner:`. Some use block-scalar descriptions (`description: |-`). 2-space comment lines (`  # TODO: ...`) sit between entries. All must split and parse correctly (Task 2 fixture covers each).
3. **React StrictMode / remount runs the loader effect twice.** Packages must not be duplicated (Task 4 dedupes via abort; manual check in Task 4).
4. **Network failure mid-stream.** The user should see an error with Retry, and Retry must restart from an empty list instead of appending duplicates (Task 4 manual check with DevTools offline).
5. **Detail URL for an unknown name, or with a trailing slash, opened directly.** It shows a loading state until the stream finishes, then "not found" with a search link (Task 3 tests `resolvePackage`; Task 6 manual check).

---

### Task 1: Project scaffold

**Files:**
- Create: `vite.config.ts`, `tsconfig.json`, `src/Root.tsx`, `src/App.tsx`, `src/pages/HomePage.tsx` (placeholder), `vitest.config.ts`
- Modify: `package.json` (scripts, deps)

**Interfaces:**
- Produces: `pnpm dev`, `pnpm build` (output `dist/public`), `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm fmt`.

- [ ] **Step 1: Create branch** `git switch -c feat/first-release`
- [ ] **Step 2: Add deps** `pnpm add js-yaml @leeoniya/ufuzzy` and `pnpm add -D @types/js-yaml` (skip the types package if `js-yaml` ships its own) and `pnpm add -D vitest`. If Vitest rejects Vite 8 as a peer, use the newest Vitest whose peer range includes Vite 8, and note the version in the commit message.
- [ ] **Step 3: Scripts in `package.json`:** `dev: vite`, `build: vite build`, `preview: vite preview`, `test: vitest run`, `typecheck: tsc --noEmit`, `lint: oxlint`, `fmt: oxfmt`. Remove `main` and the placeholder `test`.
- [ ] **Step 4: `vite.config.ts`** with `funstackStatic({ root: "./src/Root.tsx", app: "./src/App.tsx" })`, `react()`, and `optimizeDeps: { exclude: ["@funstack/ui"] }`. **`vitest.config.ts`**: `environment: "node"`, `include: ["src/**/*.test.ts"]`. Keep it separate from the funstack plugin.
- [ ] **Step 5: `tsconfig.json`**: strict, `jsx: "react-jsx"`, `module/moduleResolution: "bundler"`, `lib: ["ES2024", "DOM", "DOM.Iterable"]`, `noEmit`, plus `contentMappers: [{ package: "css-modules-content-mapper" }]` per that package's README. If `navigation` (the Navigation API) is untyped, add `@types/dom-navigation` as a devDependency.
- [ ] **Step 6: `src/Root.tsx`**: `<html lang="en">` with charset, viewport, `<title>aqua-explorer</title>`, and `<body>{children}</body>`. **`src/App.tsx`**: `<Router routes={[route({ path: "/", component: <HomePage /> })]} />`, with `route` from `@funstack/router/server`. `HomePage` is a `"use client"` placeholder `<h1>aqua-explorer</h1>`.
- [ ] **Step 7: Verify.** Run `pnpm typecheck && pnpm build`, expect success and `dist/public/index.html`. Run `pnpm dev`, open `/`, and expect the heading.
- [ ] **Step 8: Commit** `chore: scaffold funstack static app`

---

### Task 2: Registry stream → packages (pure logic)

**Files:**
- Create: `src/registry/types.ts`, `src/registry/config.ts`, `src/registry/split.ts`, `src/registry/parse.ts`, `src/registry/stream.ts`
- Create: `src/registry/__fixtures__/sample.yaml`
- Test: `src/registry/split.test.ts`, `src/registry/parse.test.ts`, `src/registry/stream.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // types.ts
  export type Package = {
    name: string;                 // aqua package name
    description: string | null;   // trimmed
    repo: { owner: string; name: string } | null;
    type: string | null;          // top-level `type`
    aliases: string[];            // aliases[].name
    commands: string[];           // files[].name, else [repo_name] (else last segment of name)
    searchWords: string[];
    supportedEnvs: string[] | null; // null = all
    link: string | null;
  };
  // config.ts
  export const REGISTRY_REF = "main";
  export function registryUrl(ref?: string): string;
  // split.ts
  export async function* splitEntries(text: AsyncIterable<string>): AsyncGenerator<string>;
  // parse.ts
  export function parseEntry(entryText: string): Package;   // throws on invalid YAML
  // stream.ts
  export async function* streamPackages(body: ReadableStream<Uint8Array>): AsyncGenerator<Package>;
  ```

- [ ] **Step 1: Fixture `sample.yaml`.** Copy verbatim from the real `registry.yaml`, header lines included:
  - the `01mf02/jaq` entry
  - the `1password/cli` entry (`type: http`, has `name` and `files`)
  - one entry with `aliases` that starts with `  - name:`, and one that starts with `  - repo_owner:`
  - one with `description: |-`
  - one with `search_words`
  - the `NetApp/trident/tridentctl` entry
  - the 2-space comment lines `  # TODO: Merge this package with eza-community/eza` and `  # https://github.com/aquaproj/aqua/issues/2649` placed between two entries

  Make the file end **without** a trailing newline.
- [ ] **Step 2: Failing tests.**
  - `split.test.ts`:
    - `splits fixture into 6 entries`
    - `each entry starts with "  - "`
    - `skips header lines` (no entry contains `packages:`)
    - `same result when text arrives one character per chunk`
  - `parse.test.ts`:
    - `jaq`: name `01mf02/jaq`, repo `{owner:"01mf02",name:"jaq"}`, type `github_release`, description `A jq clone focussed on correctness, speed, and simplicity`
    - `1password/cli`: name from `name`, type `http`, repo `null`
    - aliases entry: `aliases` equals its `aliases[].name` list
    - block-scalar description is a trimmed string
    - `search_words` mapped to `searchWords`
    - missing `supported_envs` → `null`
    - `1password/cli` commands equal its `files[].name`; jaq (no `files`) commands `["jaq"]`
    - the entry followed by the 2-space comment lines parses without error
    - `parseEntry("  - : [")` throws
  - `stream.test.ts`:
    - `streamPackages over the fixture as 1-byte chunks yields 6 packages with the same names as split+parse`
    - add one entry with a Japanese description to the stream input; it decodes intact
- [ ] **Step 3: Run** `pnpm test src/registry`. Expect FAIL (modules missing).
- [ ] **Step 4: Implement.**
  - `splitEntries`: keep a line buffer across chunks. A line beginning with `"  - "` starts a new entry. Before the first such line, discard lines. Flush the last entry at the end.
  - `parseEntry`: `jsYaml.load(entryText)` parses the indented one-element sequence. Take `[0]` and map the fields. Do **not** de-indent: the 2-space comment lines break that.
  - `streamPackages`: `body.pipeThrough(new TextDecoderStream())` → `splitEntries` → `parseEntry`. Skip and `console.warn` an entry that throws. No yielding to the browser here (Task 4 owns that).
- [ ] **Step 5: Run** `pnpm test src/registry`. Expect PASS.
- [ ] **Step 6: Smoke test against real data.** Write a throwaway script outside the repo, in the scratchpad, that runs `streamPackages` over `fetch(registryUrl())`. Expect about 2,444 packages and 0 warnings. Do not commit it.
- [ ] **Step 7: Commit** `feat: stream and parse registry entries`

---

### Task 3: Pure helpers: search, commands, random pick, lookup

**Files:**
- Create: `src/search/search.ts`, `src/packages/commands.ts`, `src/packages/resolve.ts`, `src/packages/emptyResultMessage.ts`, `src/random/pickRandom.ts`
- Test: matching `*.test.ts` next to each

**Interfaces:**
- Consumes: `Package` (Task 2)
- Produces:
  ```ts
  export const RESULT_LIMIT = 50; // UI cap, not a perf knob (spec §6.2)
  export function exactMatches(pkgs: readonly Package[], query: string): Package[]; // exact tier
  export function searchPackages(pkgs: readonly Package[], query: string, limit?: number): Package[];
  export function aquaGenerateCommand(name: string): string;    // "aqua g -i <name>"
  export function aquaYamlLine(name: string): string;           // "- name: <name>"
  export function packageUrl(name: string): string;             // "/packages/" + each segment encodeURIComponent'd
  export type Resolved = { kind: "found"; pkg: Package } | { kind: "pending" } | { kind: "notFound" };
  export function resolvePackage(pkgs: readonly Package[], done: boolean, name: string): Resolved;
  export function pickRandom<T>(items: readonly T[], rand?: () => number): T; // throws on empty
  export function emptyResultMessage(done: boolean, loaded: number): string;
  ```

- [ ] **Step 1: Failing tests.**
  - search:
    - `"" → []`, `"   " → []`
    - `"ripgrep"` ranks `BurntSushi/ripgrep` first over a package that mentions ripgrep only in its description
    - exact tier: `"terraform"` → `hashicorp/terraform` first (last name segment); `"gh"` → a package whose `commands` include `gh` first; `"TERRAFORM"` behaves like `"terraform"`
    - no duplicates between the exact tier and the fuzzy results
    - typo: `"kubctl"` finds a package named `.../kubectl`
    - matches via alias, via search word, and via command name
    - honours `limit`
    - regex-like input `"(["` does not throw
  - commands:
    - `aquaGenerateCommand("BurntSushi/ripgrep") === "aqua g -i BurntSushi/ripgrep"`
      - `packageUrl("a/b c") === "/packages/a/b%20c"`
  - resolve:
    - found while loading → `found`
    - missing while loading → `pending`
    - missing when done → `notFound`
    - lookup is exact (case-sensitive) and also matches alias names
  - pickRandom:
    - `rand=()=>0` → first item, `rand=()=>0.999` → last item
    - empty array throws
  - emptyResultMessage:
    - `(false, 1234)` → `"Not found yet. Still loading (1,234 packages so far)…"`
    - `(true, 2444)` → `"Not in aqua-registry."`
- [ ] **Step 2: Run** `pnpm test`. Expect FAIL.
- [ ] **Step 3: Implement.** For search, use `new uFuzzy({ intraMode: 1, intraIns: 1 })`, created once at module scope.
  1. Exact tier (`exactMatches`).
  2. `uf.search` over a haystack of `name + commands + aliases + searchWords` per package, ranked by `order`.
  3. `uf.search` over descriptions.

  Concatenate in that order, de-duplicate, and slice to `limit`. Build the haystacks from `pkgs` on each call, which is O(n) and negligible. Do not cache across calls.
- [ ] **Step 4: Run** `pnpm test`. Expect PASS.
- [ ] **Step 5: Commit** `feat: add search, commands, lookup and random helpers`

---

### Task 4: RegistryProvider (streaming into React)

**Files:**
- Create: `src/registry/RegistryProvider.tsx` (`"use client"`), `src/registry/yieldToMain.ts`
- Modify: `src/App.tsx` (wrap `Router` in `RegistryProvider`)

**Interfaces:**
- Consumes: `streamPackages`, `registryUrl` (Task 2)
- Produces:
  ```ts
  export type RegistryStatus = "loading" | "done" | "error";
  export type Registry = {
    packages: readonly Package[];
    status: RegistryStatus;
    error: unknown;
    complete: Promise<readonly Package[]>; // resolves when status becomes "done", rejects on "error"
    retry: () => void;
  };
  export function RegistryProvider(props: { children: React.ReactNode }): React.JSX.Element;
  export function useRegistry(): Registry;
  export function yieldToMain(): Promise<void>; // scheduler.yield() if present, else MessageChannel/setTimeout(0)
  ```

- [ ] **Step 1: Implement `yieldToMain`** as specified above. It takes no numeric argument.
- [ ] **Step 2: Implement `RegistryProvider`.**
  - Hold `attempt: number` in state, and key all loading state by attempt.
  - In `useEffect([attempt])`: create an `AbortController` and a fresh `Promise.withResolvers` for `complete`. Reset `packages` to `[]`. Then `fetch(registryUrl(), { signal })` and, for each package from `streamPackages`, call `startTransition(() => setPackages(p => [...p, pkg]))`, then `await yieldToMain()`. Stop if `signal.aborted`.
  - At the end, set status to `done` in `startTransition` and resolve `complete`. On error (not abort), set status to `error` and reject `complete`.
  - Cleanup aborts the controller.
  - `retry` increments `attempt`.
  - Attach a no-op `.catch` to `complete` so an unobserved rejection is not reported.
- [ ] **Step 3: Temporary debug view.** In `HomePage`, render `status` and `packages.length`.
- [ ] **Step 4: Manual verification** (`pnpm dev`, Chrome DevTools):
  - The count rises progressively to ~2,444, then shows `done`. With StrictMode in dev, the final count is not doubled.
  - With 6x CPU throttle, typing into a temporary `<input>` stays responsive during load, and the count still rises progressively rather than jumping at the end. If it only jumps at the end, stop and report. Do not add a batch size.
  - Set the Network tab offline mid-load and expect status `error`. Go back online, call `retry` (temporary button), and expect the count to restart from 0, ending at ~2,444.
- [ ] **Step 5: Remove the temporary debug UI and commit** `feat: stream registry into React via transitions`

---

### Task 5: Layout, command helpers and Home search page

UI follows spec §6.5 and the mockups (https://claude.ai/artifact/UwU6KJJRQCmFxqzLfbCjf2).

**Files:**
- Create: `src/pages/Layout.tsx` (`"use client"`), `src/pages/Layout.module.css`, `src/styles/global.css`, `src/components/CopyButton.tsx`, `src/components/CopyButton.module.css`, `src/components/Icon.tsx`, `src/components/LoadStatus.tsx`, `src/components/RegistryErrorBoundary.tsx`, `src/pages/HomePage.module.css`, `src/packages/generateFlags.ts`
- Modify: `src/packages/commands.ts`, `src/packages/commands.test.ts`, `src/pages/HomePage.tsx`, `src/App.tsx`, `package.json`
- Test: `src/packages/commands.test.ts`, `src/packages/generateFlags.test.ts`

**Interfaces:**
- Consumes: `useRegistry` (Task 4); `searchPackages`, `RESULT_LIMIT`, `emptyResultMessage`, `packageUrl` (Task 3); `REGISTRY_REF`
- Produces:
  ```ts
  // commands.ts (aquaYamlLine is removed)
  export type GenerateFlags = { global: boolean; detail: boolean };
  export const DEFAULT_GENERATE_FLAGS: GenerateFlags; // both false
  export function aquaGenerateCommand(name: string, flags?: GenerateFlags): string;
  // generateFlags.ts
  export const GENERATE_FLAGS_KEY = "aqua-explorer:generate-flags";
  export function parseGenerateFlags(raw: string | null): GenerateFlags; // invalid → defaults
  export function useGenerateFlags(): [GenerateFlags, (next: GenerateFlags) => void]; // localStorage-backed, shared across components and tabs
  // CopyButton.tsx
  export function CopyButton(props: { text: string; ariaLabel: string; children: React.ReactNode; tone?: "light" | "dark" }): React.JSX.Element;
  // Icon.tsx: inline stroke SVG icons, aria-hidden unless given a label
  export function Icon(props: { name: IconName; size?: number; label?: string }): React.JSX.Element;
  ```
  A pathless layout route sits at match index 0, and the pages are its children.

- [ ] **Step 1: Failing tests.**
  - commands:
    - `aquaGenerateCommand("BurntSushi/ripgrep") === "aqua generate -i BurntSushi/ripgrep"`
    - `aquaGenerateCommand("x/y", { global: true, detail: true }) === "aqua generate -i -g --detail x/y"`
    - `{ global: false, detail: true }` → `"aqua generate -i --detail x/y"`
    - Delete the `aquaYamlLine` test.
  - generateFlags:
    - `parseGenerateFlags(null)` → defaults
    - `parseGenerateFlags("{")` → defaults
    - `parseGenerateFlags('{"global":true}')` → `{ global: true, detail: false }`
    - non-boolean values are ignored
- [ ] **Step 2: Run** `pnpm test src/packages`. Expect FAIL.
- [ ] **Step 3: Implement** the command helpers and `parseGenerateFlags`. `useGenerateFlags` uses `useSyncExternalStore` over `localStorage`, plus the `storage` event and an in-module listener set. This is a user preference, not streamed data, so a sync store is fine here. The server snapshot is the defaults.
- [ ] **Step 4: Run** `pnpm test`. Expect PASS.
- [ ] **Step 5: Fonts and global styles.** Run `pnpm add @fontsource-variable/geist @fontsource-variable/geist-mono`. Import both, plus `src/styles/global.css` (colour tokens as CSS custom properties from spec §6.5, `body { margin: 0; font-family: "Geist Variable", system-ui, sans-serif }`, and a `.mono` / `code` rule using "Geist Mono Variable"), from `Layout.tsx`.
- [ ] **Step 6: Routes in `App.tsx`:** `route({ component: <Layout />, children: [route({ path: "/", component: <HomePage /> })] })`.
- [ ] **Step 7: `Layout`.**
  - Header: the mono `aqua-explorer` link to `/`, and a "Random" link to `/random` with a dice icon. The link is at least 44px tall.
  - Footer: `registry: <REGISTRY_REF>`, then the package count with `tabular-nums`, or `<LoadStatus />` ("Loading… N packages") while loading.
  - `<RegistryErrorBoundary>` wraps `<Outlet />`. When `status === "error"` it shows the error box from the mockup: "Couldn't load the registry.", "…interrupted after N packages." and a Retry `Button` whose `action` is `retry`.
- [ ] **Step 8: `CopyButton`.** Use `Button` from `@funstack/ui/button` with `action={() => navigator.clipboard.writeText(text)}`. After the action resolves, show a check icon and "Copied" (set in `startTransition`). It reverts when the button loses focus or `text` changes. No timer.
- [ ] **Step 9: `HomePage`.**
  - Label "Is it in aqua? Search by name, command or keyword", and a native `<input type="search" autoFocus>` controlled by local `query` state, initialised from `?q`.
  - On change: `setQuery`, then `setSearchParams({ q }, { replace: true })`, removing `q` when empty.
  - `const deferred = useDeferredValue(query)`. Results come from `searchPackages(packages, deferred)`.
  - A memoized `ResultRow` shows the mono name linking to `packageUrl(name)`, the description, and a `CopyButton` showing a clipboard icon plus mono `aqua generate`, with `ariaLabel="Copy aqua generate command for <name>"` and `text = aquaGenerateCommand(name, flags)` from `useGenerateFlags()`.
  - Empty query: show only the box. No results: the messages from `emptyResultMessage` (the done state adds "Checked all N packages.").
  - Dim the list while `query !== deferred`.
- [ ] **Step 10: Browser verification** with the scratchpad Playwright scripts against `pnpm dev`, plus a screenshot to compare with the mockup:
  - typing right after load never lags
  - "ripgrep" puts `BurntSushi/ripgrep` first
  - a nonsense query shows the loading message, then "Not in aqua-registry."
  - copy writes `aqua generate -i BurntSushi/ripgrep` (grant clipboard permissions in the Playwright context)
  - Back from a detail link restores `?q`
- [ ] **Step 11: Run** `pnpm typecheck && pnpm lint && pnpm test`. Expect clean.
- [ ] **Step 12: Commit** `feat: add layout, search page and aqua generate copy`

---

### Task 6: Package detail page (layout B)

**Files:**
- Create: `src/pages/PackagePage.tsx` (`"use client"`), `src/pages/PackagePage.module.css`, `src/packages/installType.ts`, `src/packages/platforms.ts`, `src/components/GenerateCommand.tsx`
- Modify: `src/App.tsx`
- Test: `src/packages/installType.test.ts`, `src/packages/platforms.test.ts`

**Interfaces:**
- Consumes: `useRegistry`, `resolvePackage`, `aquaGenerateCommand`, `useGenerateFlags`, `CopyButton`, `Icon` (Tasks 3–5)
- Produces:
  ```ts
  export type PackageRouteState = { arrivedVia?: "random" };
  // installType.ts
  export function installTypeInfo(type: string | null): { label: string; icon: IconName };
  // platforms.ts
  export type Os = "darwin" | "linux" | "windows";
  export type Arch = "amd64" | "arm64";
  export function supportedPlatforms(envs: string[] | null): { os: Os; arches: Arch[] }[]; // only supported OSes, in darwin/linux/windows order
  // GenerateCommand.tsx: the two toggles + command block + CopyButton
  export function GenerateCommand(props: { name: string }): React.JSX.Element;
  ```
  The detail route is at **match index 1** under the layout: `path: "/packages/:name+"`, defined with `routeState<PackageRouteState>()`.

- [ ] **Step 1: Failing tests.**
  - installType: each of the 7 types maps to its spec §6.5 label; `"something_new"` → label `"something_new"`; `null` → `"Unknown"`.
  - platforms:
    - `null` → all three OSes, each `["amd64","arm64"]`
    - `["darwin","linux"]` → darwin and linux, both arches, no windows
    - `["darwin","linux","amd64"]` → darwin and linux both arches, plus windows `["amd64"]`
    - `["linux/amd64"]` → linux `["amd64"]` only
    - `["darwin","linux","windows/amd64"]` → windows `["amd64"]`
    - order is always darwin, linux, windows
- [ ] **Step 2: Run** `pnpm test src/packages`. Expect FAIL.
- [ ] **Step 3: Implement** both helpers. Each env entry is an OS (all arches), an arch (that arch on every OS), or an `os/arch` pair; take the union.
- [ ] **Step 4: Run** `pnpm test`. Expect PASS.
- [ ] **Step 5: Route.** Add `routeState<PackageRouteState>()({ path: "/packages/:name+", component: <PackagePage /> })` as a layout child. Confirm `params.name` receives the full multi-segment name (e.g. `NetApp/trident/tridentctl`). If `:name+` is unsupported, use `/packages/*` and note it in the commit.
- [ ] **Step 6: `PackagePage`.**
  - Resolution uses `resolvePackage(packages, status === "done", name)`:
    - `pending` → `use(complete)` inside the page's own `<Suspense fallback="Loading…">`, then re-resolve
    - `notFound` → "`<name>` is not in aqua-registry." plus a link to `/?q=<last segment>`
  - Found:
    - When `state?.arrivedVia === "random"`, show the "Random pick" eyebrow and a "Pull again" primary link to `/random`.
    - Mono h1 name, then the description.
    - The layout B table: header row Repository / Install type / Supported environments, one value row, horizontal rules only, in an `overflow-x: auto` box.
      - Repository cell: GitHub icon and repo link, plus `link` when present.
      - Install type cell: `installTypeInfo` icon and label in a pill.
      - Supported environments cell: one labelled OS icon per `supportedPlatforms` entry. Arches follow an OS only when it lacks either arch; when every shown OS has both, end with "amd64 · arm64".
    - "Add it to your project" heading, then `<GenerateCommand name={pkg.name} />`: two checkboxes bound to `useGenerateFlags()` ("Include description and link `--detail`", "Global configuration `-g`"), then the dark command block `$ aqua generate -i …` with a `CopyButton` labelled "Copy".
  - Keep the registry section a separate component so a later GitHub section can sit in its own Suspense boundary (spec §7.4).
- [ ] **Step 7: Browser verification** (Playwright plus screenshots compared with the mockup):
  - `/packages/NetApp/trident/tridentctl` opened directly renders.
  - `/packages/BurntSushi/ripgrep/` (trailing slash) works.
  - `/packages/does/not-exist` shows Loading…, then not found.
  - Toggling `-g` changes the command here and on Home's copy button after a reload (localStorage).
  - No network requests besides the registry fetch.
- [ ] **Step 8: Run** `pnpm typecheck && pnpm lint && pnpm test`. Expect clean.
- [ ] **Step 9: Commit** `feat: add package detail page`

---

### Task 7: Random route

**Files:**
- Create: `src/pages/RandomPage.tsx` (`"use client"`), `src/random/navigateFromRandom.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `useRegistry` (`complete`), `pickRandom`, `packageUrl` (Task 3), `PackageRouteState` (Task 6)
- Produces: `export function navigateFromRandom(name: string): void` in `src/random/navigateFromRandom.ts`

- [ ] **Step 1: Route.** Add `route({ path: "/random", component: <RandomPage /> })` under the layout.
- [ ] **Step 2: `RandomPage`.**
  - Wrap in `<Suspense fallback="Picking a random package…">`.
  - The inner component calls `use(complete)` (waits for full load, spec §6.4) and picks once per mount: hold the pick in a `useState` initializer.
  - In `useEffect`, call `navigateFromRandom(pick.name)`, which runs `navigation.navigate(packageUrl(pick.name), { history: "replace", state: { __routeStates: [undefined, { arrivedVia: "random" } satisfies PackageRouteState] } })`. Index 1 is the detail route's match position under the layout. This relies on the router's documented `__routeStates` layout (router docs, ApiUtilitiesPage). Keep this the only place that knows that layout, with a comment.
- [ ] **Step 3: Manual verification.**
  - Click 🎲 Random in the header and land on a detail page that shows `🎲 Pull again`. The URL in history is the detail URL, not `/random`.
  - Pull again 3 times, then press Back twice: you see the previous packages, each still showing `🎲 Pull again`.
  - Open a pulled detail URL in a new tab: no `🎲 Pull again`.
  - Click Random before loading finishes: the fallback shows until done.
- [ ] **Step 4: Fallback (user-approved).** If the per-entry state does not survive (for example, the button never appears or is lost on Back), remove `arrivedVia`, the state write and the `🎲 Pull again` link, and keep the header link only. Note this in the commit message.
- [ ] **Step 5: Run** `pnpm typecheck && pnpm lint && pnpm test`. Expect clean.
- [ ] **Step 6: Commit** `feat: add random package route`

---

### Task 8: Production build and hosting config

**Files:**
- Create: host config (Vercel default: `vercel.json`)

- [ ] **Step 1: Confirm the host with the user** (spec §9: undecided; Vercel leading; it must rewrite unknown paths to `index.html` with status 200, served at the domain root). Do not deploy without this answer.
- [ ] **Step 2: Vercel config** (if chosen): `vercel.json` with `buildCommand: "pnpm build"`, `outputDirectory: "dist/public"`, `rewrites: [{ "source": "/(.*)", "destination": "/index.html" }]`. For Cloudflare Workers: `wrangler.jsonc` with `assets: { directory: "dist/public", not_found_handling: "single-page-application" }`.
- [ ] **Step 3: Local check.** Run `pnpm build && pnpm preview`. Open `/packages/BurntSushi/ripgrep` directly and `/random`; both work.
- [ ] **Step 4: Commit** `chore: add hosting config`
- [ ] **Step 5: After the user deploys,** verify with `curl -sI <deployed>/packages/BurntSushi/ripgrep` that the status is **200**, and that the page works in a browser.
