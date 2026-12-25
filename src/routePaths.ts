/**
 * URLPattern pathnames of the app's routes. The router and analytics both use these,
 * so a route can't be renamed in one place and missed in the other.
 */
export const ROUTE_PATHS = {
  home: "/",
  package: "/packages/:name+",
  random: "/random",
  privacy: "/privacy",
} as const;
