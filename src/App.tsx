import { Router } from "@funstack/router";
import { route, routeState } from "@funstack/router/server";
import { defer } from "@funstack/static/server";
import { Suspense } from "react";
import { HomePage, type HomeState } from "./pages/HomePage.tsx";
import { Layout } from "./pages/Layout.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { PackagePage, type PackageRouteState } from "./pages/PackagePage.tsx";
import { PrivacyPage } from "./pages/PrivacyPage.tsx";
import { RandomPage } from "./pages/RandomPage.tsx";
import { RegistryProvider } from "./registry/RegistryProvider.tsx";
import { ROUTE_PATHS } from "./routePaths.ts";

// Routes are defined in this server component (route()/routeState() from the router's
// server entry). Client pages are passed as component references, so on the client they
// are still functions and receive the router's props (params, state, setStateSync).
// Static pages are server components passed as elements: rendered at build time into the
// RSC payload, their code never reaches the client bundle (they get no route props).
const routes = [
  route({
    component: Layout,
    children: [
      routeState<HomeState>()({ path: ROUTE_PATHS.home, component: HomePage }),
      // Match index 1 under the layout: /random writes PackageRouteState at that index.
      routeState<PackageRouteState>()({ path: ROUTE_PATHS.package, component: PackagePage }),
      route({ path: ROUTE_PATHS.random, component: RandomPage }),
      route({
        path: ROUTE_PATHS.privacy,
        // A separate payload, fetched only when /privacy renders, so other pages don't
        // download the policy text. Client navigation runs in a transition and keeps the
        // previous page up until it arrives; the null fallback shows only on direct load.
        component: (
          <Suspense fallback={null}>{defer(<PrivacyPage />, { name: "PrivacyPage" })}</Suspense>
        ),
      }),
      // Catch-all so unknown paths (served index.html by the host's SPA fallback) aren't blank.
      route({ path: "/*", component: <NotFoundPage /> }),
    ],
  }),
];

export default function App() {
  return (
    <RegistryProvider>
      <Router routes={routes} />
    </RegistryProvider>
  );
}
