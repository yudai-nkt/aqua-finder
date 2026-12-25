# Web Analytics and Privacy Policy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record page views with Vercel Web Analytics and publish a privacy policy at `/privacy`.

**Architecture:**
- `Layout` renders `@vercel/analytics/react`'s `<Analytics>` with `path` and `route` taken from the router's location.
- Passing `route` disables the package's History-API auto-tracking. It then sends a page view whenever both `route` and `path` are truthy (verified in `@vercel/analytics` 2.0.1 source).
- `/privacy` is a client route inside the existing layout.

**Tech Stack:** React 19.3, `@funstack/router`, `@vercel/analytics` 2.0.1, CSS Modules, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-web-analytics-privacy-design.md`

## Global Constraints

- No custom events, no Speed Insights, no consent banner.
- Never send query strings or hashes. Search terms and `localStorage` contents never leave the device.
- Mode stays `auto`, so local development sends nothing.
- Policy contact: `https://github.com/yudai-nkt/aqua-finder/issues`, owner shown as `yudai-nkt`. No email.
- Policy links:
  - https://vercel.com/legal/privacy-notice
  - https://vercel.com/docs/analytics/privacy-policy
  - https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement
- CSS: Grid where it fits (see memory / spec §6.5 of the main design).

## Review Focus

1. **Client-side navigation**: Search → detail → Back → Random → Pull again must give exactly one page view per page shown (Task 1 browser check with `mode="development"` logging).
2. **`/random`**: it replace-navigates at once and must not add a page view of its own (`analyticsRoute("/random") === null`, Task 1 test).
3. **Unknown paths**: they return `null`, so no page view is sent. This is accepted: they are not real pages (Task 1 test).
4. **URLs with `?q=` or `#…`**: the sent URL has neither (Task 1 `stripUrl` test).
5. **Trailing slash or encoded names**: `/packages/a/b/` and `/packages/a%20b/c` map to `/packages/[...name]` (Task 1 test).

---

### Task 1: Page-view tracking

**Files:**
- Create: `src/analytics/analytics.ts`, `src/analytics/analytics.test.ts`
- Modify: `src/pages/Layout.tsx`, `package.json` (add `@vercel/analytics`)

**Interfaces:**
- Produces:
  ```ts
  /** Route pattern reported to Vercel, or null to skip the page view. */
  export function analyticsRoute(pathname: string): string | null;
  /** beforeSend: drop query string and hash from event.url. */
  export function stripUrl<E extends { url: string }>(event: E): E;
  ```

- [ ] **Step 1: Failing tests** in `analytics.test.ts`:
  - `analyticsRoute("/")` → `"/"`
  - `analyticsRoute("/packages/BurntSushi/ripgrep")` → `"/packages/[...name]"`
  - `analyticsRoute("/packages/NetApp/trident/tridentctl/")` → `"/packages/[...name]"`
  - `analyticsRoute("/packages/a%20b/c")` → `"/packages/[...name]"`
  - `analyticsRoute("/packages/")` → `null`
  - `analyticsRoute("/privacy")` → `"/privacy"`
  - `analyticsRoute("/random")` → `null`
  - `analyticsRoute("/pakages/x")` → `null`
  - `stripUrl({ type: "pageview", url: "https://aqua-finder.vercel.app/?q=rg#x" }).url` → `"https://aqua-finder.vercel.app/"`
  - `stripUrl` keeps other fields (for example `type`) unchanged
- [ ] **Step 2: Run** `pnpm test src/analytics`. Expect FAIL (module missing).
- [ ] **Step 3: Implement** both functions. `stripUrl` uses `new URL()` and clears `search` and `hash`; if the URL fails to parse, return the event with the URL cut at the first `?` or `#`.
- [ ] **Step 4: Run** `pnpm test`. Expect PASS.
- [ ] **Step 5: Wire it up.**
  - Run `pnpm add @vercel/analytics`.
  - In `Layout`, render `<Analytics path={location.pathname} route={analyticsRoute(location.pathname)} beforeSend={stripUrl} />`, importing `Analytics` from `@vercel/analytics/react` and reading `location` from `useLocation()`.
- [ ] **Step 6: Browser check** (Playwright against `pnpm dev`):
  - Temporarily pass `mode="development"` (the package then logs `[Vercel Web Analytics] [pageview] …` to the console instead of sending).
  - Run Home → search → open a result → Back → Random → Pull again → `/privacy` (once Task 2 exists; until then skip it) → `/pakages/x`.
  - Expected: one pageview log per page shown, with route `/` or `/packages/[...name]` and no `?`/`#` in the URL; none for `/random` or the unknown path.
  - Also confirm the spec's assumption: with a plain `<Analytics />` (no `route`), client-side navigations log no page view. Record the result in the commit message.
  - Remove `mode="development"` afterwards.
- [ ] **Step 7: Run** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Expect all clean; `dist/public/index.html` must not reference any non-same-origin script.
- [ ] **Step 8: Commit** `feat: record page views with Vercel Web Analytics`

---

### Task 2: Privacy policy page

**Files:**
- Create: `src/pages/PrivacyPage.tsx` (`"use client"`), `src/pages/PrivacyPage.module.css`
- Modify: `src/AppRouter.tsx` (route `/privacy` before the `/*` catch-all), `src/pages/Layout.tsx` and `src/pages/Layout.module.css` (footer link), `src/registry/config.ts` (`ISSUES_URL`)

**Interfaces:**
- Consumes: `analyticsRoute` (Task 1) already maps `/privacy`.
- Produces: `export const ISSUES_URL = "https://github.com/yudai-nkt/aqua-finder/issues";` in `config.ts`, next to `SOURCE_REPO_URL`.

- [ ] **Step 1: Route.** Add `route({ path: "/privacy", component: PrivacyPage })` to the layout's children, before the `/*` route.
- [ ] **Step 2: Page.** `<article>` with `<h1>Privacy</h1>`, "Last updated: December 25, 2026", and these `<h2>` sections. Write the copy in English from the spec's facts:
  1. **Who runs this site**: Aqua Finder is an unofficial tool run by GitHub user `yudai-nkt`. Questions go to the GitHub Issues (`ISSUES_URL`).
  2. **Analytics**: Vercel Web Analytics records, per page view, the timestamp, page URL (without query string), page pattern, referrer, approximate location (country, region and possibly city), OS and browser with versions, and device type. It uses no third-party cookies. Visitors are counted with a hash of the request that is discarded after 24 hours. Data is not tied to individuals or IP addresses. Link the Vercel analytics privacy page.
  3. **What is not collected**: search terms, copied commands, which packages you copy, and any account information (there are no accounts).
  4. **Stored on your device**: the "Include description and link" / "Global configuration" toggles, kept in `localStorage` under `aqua-finder:generate-flags`. Never sent anywhere; clearing site data removes them.
  5. **Third parties your browser contacts**: Vercel (hosting and analytics) and GitHub (`raw.githubusercontent.com`, to download the aqua-registry data each visit), each with a link to its privacy policy. Their own policies apply to those requests.
  6. **Changes**: changes are published on this page and in the repository history.
- [ ] **Step 3: Footer.** Add a "Privacy" link (`/privacy`) beside "Source" in `.footerRow`. Keep the existing flex row and push the pair right as "Source" is today.
- [ ] **Step 4: Styles.** Use a Grid stack: headings and paragraphs with spacing matching the detail page sections, a max line length set by the existing body column, and links in the accent colour.
- [ ] **Step 5: Browser check.**
  - `/privacy` opened directly renders the page.
  - The footer link navigates there client-side.
  - Every external link resolves (`curl -sL -o /dev/null -w '%{http_code}'` returns 200).
  - With Task 1's temporary `mode="development"`, opening `/privacy` logs exactly one page view with route `/privacy`.
  - Screenshots at 1024px and 375px read well.
  - Other pages are pixel-identical to before, except for the footer band.
- [ ] **Step 6: Run** `pnpm typecheck && pnpm lint && pnpm test && pnpm exec oxfmt --list-different`. Expect clean.
- [ ] **Step 7: Commit** `feat: add privacy policy page`

---

### After both tasks (owner)

- Enable Web Analytics in the Vercel project (Analytics tab), merge, and confirm the dashboard shows page views.
