import { packageUrl } from "../packages/commands.ts";
import type { PackageRouteState } from "../pages/PackagePage.tsx";

/** Match index of the detail route: the pathless layout is 0, the detail page is 1 (see the routes in App.tsx). */
const DETAIL_ROUTE_INDEX = 1;

/**
 * Replace-navigates to a package's detail page, marking the new history entry as "arrived via
 * Random". This is the only place that knows the router's per-entry state layout
 * (`__routeStates`, indexed by route match position; documented in @funstack/router's
 * routeState() reference). The mark stays out of the URL, so shared links never show it.
 */
export function navigateFromRandom(name: string): void {
  const routeStates: (PackageRouteState | undefined)[] = [];
  routeStates[DETAIL_ROUTE_INDEX] = { arrivedVia: "random" };
  void navigation.navigate(packageUrl(name), {
    history: "replace",
    state: { __routeStates: routeStates },
  });
}
