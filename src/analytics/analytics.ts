import { ROUTE_PATHS } from "../routePaths.ts";

/** Routes that send page views, and the pattern each one is reported as. */
const TRACKED: readonly { pattern: URLPattern; reported: string }[] = [
  { pattern: new URLPattern({ pathname: ROUTE_PATHS.home }), reported: "/" },
  { pattern: new URLPattern({ pathname: ROUTE_PATHS.package }), reported: "/packages/[...name]" },
  { pattern: new URLPattern({ pathname: ROUTE_PATHS.privacy }), reported: "/privacy" },
];

/**
 * The route pattern reported to Vercel Web Analytics for a pathname, or null to send no page view.
 * `/random` immediately replaces itself with a detail page, and unknown paths are not pages.
 * Like the router, a single trailing slash is ignored.
 */
export function analyticsRoute(pathname: string): string | null {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return TRACKED.find(({ pattern }) => pattern.test({ pathname: normalized }))?.reported ?? null;
}

/** `beforeSend` hook: never send the query string or hash. */
export function stripUrl<E extends { url: string }>(event: E): E {
  let url: string;
  try {
    const parsed = new URL(event.url);
    parsed.search = "";
    parsed.hash = "";
    url = parsed.href;
  } catch {
    url = event.url.split(/[?#]/, 1)[0]!;
  }
  return { ...event, url };
}
