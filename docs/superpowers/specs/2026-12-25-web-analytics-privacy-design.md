# Web Analytics and privacy policy — Design (short)

Date: 2026-12-25
Status: Approved

## Intent

The owner wants page views and rough visitor location for Aqua Finder
(https://aqua-finder.vercel.app) using Vercel Web Analytics. Visitors get a
privacy policy that says plainly what is and isn't collected.

## Goals, non-goals, anti-goals

- Goals:
  - Record a page view for every page shown: first load and client-side
    navigations.
  - Publish a privacy policy at `/privacy`, linked from the footer.
- Non-goals:
  - Custom events (copies, Random pulls, failed searches).
  - Speed Insights.
  - A consent banner.
- Anti-goals:
  - Sending search terms, copied commands or anything from `localStorage`.
  - Adding a third-party script host; the script is first-party
    `/_vercel/insights/script.js`.
  - Tracking in local development.

## Constraints and facts

- `@vercel/analytics` 2.0.1, React entry: `<Analytics />` injects the script.
  Its automatic tracking relies on the History API. The router uses the
  Navigation API (`navigation.intercept`), so client-side navigations are
  likely missed. The implementation must confirm this before relying on
  either behaviour.
- What Vercel Web Analytics stores, per https://vercel.com/docs/analytics/privacy-policy
  (updated 2026-10-29):
  - stored per event: timestamp, URL, dynamic path, referrer, filtered query
    params, geolocation (country, region, city), OS and version, browser
    and version, device type, script version;
  - visitors are identified by a hash of the request that is discarded
    after 24 hours;
  - no third-party cookies, and data is not tied to individuals or IP
    addresses.
- Web Analytics must be enabled in the Vercel project's dashboard. The
  package does not do this.
- Contact for the policy: GitHub Issues of `yudai-nkt/aqua-finder` (owner
  shown as GitHub account `yudai-nkt`). No email address.

## Approaches

| | Approach | Trade-off | Picked |
|---|---|---|---|
| Tracking A | `<Analytics path route />` fed from the router's location | Declarative, reliable with the Navigation API | **Yes** |
| Tracking B | `<Analytics />` with automatic tracking | Likely misses client-side navigations | No |
| Tracking C | `inject()` plus manual `pageview()` calls | Same as A, but imperative | No |
| Policy A | An app route `/privacy` inside the layout | Simple and consistent; needs JS, like the rest of the app | **Yes** |
| Policy B | Static HTML generated at build time via `@funstack/static` multiple entries | Works without JS and is crawlable; much more build setup for one page | No |

## Design

- **Analytics** in `Layout`:
  `<Analytics path={location.pathname} route={routePattern} beforeSend={dropQuery} />`.
  - `routePattern` maps the path to `/`, `/packages/[...name]`, `/random`,
    `/privacy` or `null` for unknown paths, so detail pages aggregate.
    (Builder's call: `/random` never stays on screen, since it
    replace-navigates, but whatever it reports must not double-count the
    detail view.)
  - `beforeSend` strips the query string and hash from the URL.
  - Mode stays `auto`, so `pnpm dev` does not send.
- **Privacy page** `/privacy`, in English, styled like the other pages. It
  covers:
  - who runs the site and how to reach them (GitHub Issues);
  - what Vercel Web Analytics records, with the list above, including that
    location may be at city level;
  - what is not collected (search terms, copied commands);
  - `localStorage` holding only the `--detail` / `-g` toggle state, which
    never leaves the device;
    (Update 2026-12-27: `--detail` was dropped; the stored settings are now `-g` and the chosen install tool.)
  - third parties contacted, with links to their policies:
    - Vercel (hosting and analytics): https://vercel.com/legal/privacy-notice
      and https://vercel.com/docs/analytics/privacy-policy;
    - GitHub (`raw.githubusercontent.com`, for the registry):
      https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement;
  - a "last updated" date.
- **Footer**: add a "Privacy" link next to "Source".
- **Ops** (owner): enable Web Analytics in the Vercel project, then
  redeploy.

## Left to the builder

- Wording of the policy within the facts above.
- Exact markup and styles of the privacy page (Grid where it fits).
- Tests: unit-test the route-pattern mapping and `dropQuery`. In the
  browser, verify one page view per navigation in development debug mode
  (`mode="development"` logs instead of sending).
