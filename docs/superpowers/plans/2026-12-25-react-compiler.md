# React Compiler Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Compile client components with the Rust React Compiler and drop hand-written memoization, with no behaviour or visual change.

**Architecture:** `@vitejs/plugin-react` 6.4 runs `oxc-transform-react` when `compiler` is set. The server (RSC) environment is left untransformed.

**Tech Stack:** Vite 8, `@vitejs/plugin-react` 6.4.0, `oxc-transform-react` 0.164.x, React 19.3.

**Spec:** `docs/superpowers/specs/2026-12-25-react-compiler-design.md`

## Global Constraints

- `oxc-transform-react` must satisfy `>=0.152.0 <0.165.0`.
- No behaviour or visual change; the urgent render of a keystroke must not call `searchPackages`.
- No new lint tooling.

## Review Focus

1. **Keystroke cost**: with `useMemo` gone, typing must not re-run `searchPackages` on the urgent render. Expected: one call per deferred value, not two per key (Task 1 instrumented check).
2. **Components the compiler bails out of** (class components, rule violations): they must still render correctly. Expected: no fatal diagnostics, and screens unchanged (Task 1 diagnostics and screenshots).
3. **`useSyncExternalStore` snapshot identity** in `useGenerateFlags`: without `useCallback`, `setFlags` must still update every copy button. Expected: toggling `-g` updates Home after a reload (Task 1 browser check).
4. **Context value identity** in `RegistryProvider`: without `useMemo`, consumers must not render more than before while streaming. Expected: the 6× CPU typing check stays under 16 ms per key event.
5. **Analytics**: one page view per navigation, unchanged (Task 1 browser check).

---

### Task 1: Enable the compiler and remove manual memoization

**Files:**
- Modify: `vite.config.ts`, `package.json`, `src/pages/HomePage.tsx`, `src/packages/generateFlags.ts`, `src/registry/RegistryProvider.tsx`

- [ ] **Step 1: Baseline.**
  - Record pixel screenshots of the 7 screens at 1024px and 375px.
  - With temporary instrumentation (a counter on `searchPackages`), record calls per typed key and per deferred commit for "ripgrep" at 1× CPU.
- [ ] **Step 2: Install.** Run `pnpm add -D oxc-transform-react@~0.164.0`, then set `react({ compiler: { logDiagnostics: true } })` in `vite.config.ts`.
- [ ] **Step 3: Build.** Run `pnpm build` and expect no diagnostics in the output. Grep the client bundle for `react.memo_cache_sentinel` or `compiler-runtime` usage, and expect a match.
- [ ] **Step 4: Remove manual memoization.**
  - `HomePage`: compute `searchPackages(packages, deferredQuery)` inline and make `ResultRow` a plain function component.
  - `useGenerateFlags`: make `setFlags` a plain function.
  - `RegistryProvider`: build the context value inline.
- [ ] **Step 5: Re-measure** with the same instrumentation. Expected: `searchPackages` calls per typed key are no higher than the baseline (the compiler memoizes on `[packages, deferredQuery]`).
- [ ] **Step 6: Regression checks.**
  - Screenshots are pixel-identical to Step 1.
  - Playwright flows behave as before: search ranking and copy, flag persistence, detail, Random history and Back, mid-stream error then Retry, and analytics page views (debug mode).
  - At 6× CPU while typing during load, no key or input event exceeds 16 ms.
- [ ] **Step 7: Finalize.** Set `react({ compiler: true })` (drop `logDiagnostics`) and remove the instrumentation. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm exec oxfmt --list-different`; all must be clean.
- [ ] **Step 8: Commit** `feat: compile with the Rust React Compiler and drop manual memoization`
