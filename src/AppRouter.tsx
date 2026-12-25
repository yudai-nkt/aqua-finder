"use client";

import { route, routeState, Router } from "@funstack/router";
import { HomePage, type HomeState } from "./pages/HomePage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { Layout } from "./pages/Layout.tsx";
import { PackagePage, type PackageRouteState } from "./pages/PackagePage.tsx";
import { PrivacyPage } from "./pages/PrivacyPage.tsx";
import { RandomPage } from "./pages/RandomPage.tsx";

// Routes live in a client module so that route components are functions and receive
// the router's props (params, state, setStateSync). Element components get none of them.
const routes = [
  route({
    component: Layout,
    children: [
      routeState<HomeState>()({ path: "/", component: HomePage }),
      // Match index 1 under the layout: /random writes PackageRouteState at that index.
      routeState<PackageRouteState>()({ path: "/packages/:name+", component: PackagePage }),
      route({ path: "/random", component: RandomPage }),
      route({ path: "/privacy", component: PrivacyPage }),
      // Catch-all so unknown paths (served index.html by the host's SPA fallback) aren't blank.
      route({ path: "/*", component: NotFoundPage }),
    ],
  }),
];

export function AppRouter() {
  return <Router routes={routes} />;
}
