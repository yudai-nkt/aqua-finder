# React Compiler — Design (short)

Date: 2026-12-25
Status: Approved

## Intent

Let React Compiler memoize automatically, so the code keeps no hand-written
memoization and stays declarative. This is a hobby product, and the owner
chose the experimental Rust compiler on purpose.

## Goals, non-goals, anti-goals

- Goals:
  - Compile client components with React Compiler.
  - Remove `useMemo`, `memo` and `useCallback` written only for performance.
- Non-goals:
  - The server (RSC) transform. It stays at the default, off.
  - Lint rules for compiler diagnostics.
- Anti-goals:
  - Any behaviour or visual change.
  - Typing doing more work than today: the urgent render on each keystroke
    must still skip the search.

## Approaches

| Approach | Trade-off | Picked |
|---|---|---|
| Rust: `react({ compiler: true })` with `oxc-transform-react` | One package and fast, but experimental (README warning) | **Yes** (owner's choice) |
| Babel: `@rolldown/plugin-babel` + `babel-plugin-react-compiler` | Official v1.0 compiler, but three more packages and a slower build | No |

## Design

- Add `oxc-transform-react` (dev dependency) within `@vitejs/plugin-react`
  6.4's peer range (`>=0.152.0 <0.165.0`; 0.164.0 today). Set
  `react({ compiler: true })`.
- Remove the manual memoization:
  - `useMemo` around `searchPackages` and `memo(ResultRow)` in `HomePage`;
  - `useCallback` in `useGenerateFlags`;
  - `useMemo` around the `RegistryProvider` context value.
- Verify, heavily, because the compiler is experimental:
  - no compiler diagnostics in the build (`logDiagnostics: true` while
    verifying);
  - the client bundle uses `react/compiler-runtime`;
  - `searchPackages` is not re-run on the urgent render of a keystroke;
  - 7 screens at 1024px and 375px are pixel-identical;
  - search, copy, detail, Random with Back, Retry and analytics page views
    behave as before.

## Left to the builder

How to count `searchPackages` calls during verification (temporary
instrumentation, removed before commit).
