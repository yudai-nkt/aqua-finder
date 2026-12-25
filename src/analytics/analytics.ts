/**
 * The route pattern reported to Vercel Web Analytics for a pathname, or null to send no page view.
 * `/random` immediately replaces itself with a detail page, and unknown paths are not pages.
 */
export function analyticsRoute(pathname: string): string | null {
  if (pathname === "/") return "/";
  if (pathname === "/privacy" || pathname === "/privacy/") return "/privacy";
  if (/^\/packages\/[^/]+(\/[^/]+)*\/?$/.test(pathname)) return "/packages/[...name]";
  return null;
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
