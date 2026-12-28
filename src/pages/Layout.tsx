"use client";

import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../styles/global.css";
import { Outlet, useLocation, type RouteComponentProps } from "@funstack/router";
import { Analytics } from "@vercel/analytics/react";
import { Suspense, useEffect } from "react";
import { analyticsRoute, stripUrl } from "../analytics/analytics.ts";
import { Icon } from "../components/Icon.tsx";
import { PageErrorBoundary } from "../components/PageErrorBoundary.tsx";
import { ArrivedViaRandomContext } from "../random/arrivedViaRandom.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import { isFromRandom } from "../random/navigateFromRandom.ts";
import { LICENSE_URL, SOURCE_REPO_URL } from "../registry/config.ts";
import { ROUTE_PATHS } from "../routePaths.ts";
import styles from "./Layout.module.css";

/** This entry was opened by Random: kept in history so Back to it still offers "Roll again". */
export type LayoutState = { arrivedVia?: "random" };

export function Layout({
  state,
  setStateSync,
  info,
}: RouteComponentProps<Record<string, never>, LayoutState>) {
  const location = useLocation();
  const { entryId } = location;
  const persisted = state?.arrivedVia === "random";
  const viaRandom = isFromRandom(info);
  // Random marks its navigation with ephemeral `info`, which is gone when this history entry is
  // revisited (Back/Forward, reload). Sync the mark into the entry's own state, the external
  // system here, so it outlives the navigation. Rendering already reads `info`, so this commit
  // shows "Roll again" without waiting for the write. The layout keeps it, not the page, so the
  // header can read it: a route sees only its own and its ancestors' state.
  // - setStateSync writes to whatever entry is current. A navigation that starts between this
  //   commit and the effect would get the mark (and lose its own state), so write only while the
  //   entry rendered here is still current; otherwise this entry simply goes unmarked.
  // - Without the `persisted` check the write re-renders with new state and loops forever. A
  //   re-run (StrictMode) rewrites the same mark.
  // - The router's docs say `info` lasts "only during the navigation", but the router keeps it
  //   until the next navigate event, through this write and any suspension. This relies on that;
  //   e2e/random.spec.ts guards it.
  useEffect(() => {
    if (viaRandom && !persisted && navigation.currentEntry?.id === entryId) {
      setStateSync({ arrivedVia: "random" });
    }
  }, [viaRandom, persisted, entryId, setStateSync]);
  const fromRandom = persisted || viaRandom;
  const { status } = useRegistry();
  return (
    // A faint teardrop pattern sits behind <main>; Privacy, a page of running text, keeps it plain.
    // data-registry exposes the load status that only Home shows (as its package count), so
    // tests can wait for the registry on any page.
    <div
      data-registry={status}
      className={
        location.pathname === ROUTE_PATHS.privacy
          ? styles.shell
          : `${styles.shell} ${styles.patterned}`
      }
    >
      {/* route/path drive page views: the router uses the Navigation API, which the
          package's History-API auto-tracking does not see. */}
      <Analytics
        path={location.pathname}
        route={analyticsRoute(location.pathname)}
        beforeSend={stripUrl}
      />
      <header className={styles.header}>
        <a href="/" className={styles.logo}>
          Aqua Finder
        </a>
        <a
          href="/random"
          className={fromRandom ? `${styles.randomLink} ${styles.rollAgain}` : styles.randomLink}
        >
          <Icon name="dice" />
          {/* Both labels share one cell, the one not shown invisible (and so no part of the
              link's name), so the button keeps one width and the die and label never move. */}
          <span className={styles.randomLabels}>
            <span
              className={fromRandom ? styles.randomLabelHidden : styles.randomLabel}
              aria-hidden={fromRandom}
            >
              Roll the dice
            </span>
            <span
              className={fromRandom ? styles.randomLabel : styles.randomLabelHidden}
              aria-hidden={!fromRandom}
            >
              Roll again
              <Icon name="refresh" size={16} />
            </span>
          </span>
        </a>
      </header>
      <main className={styles.main}>
        {/* For pages that suspend without a boundary of their own (the deferred privacy page).
            It must stay mounted across navigations, so it sits outside the keyed boundary: a
            boundary that is already showing content lets a navigation transition keep the
            previous page up while the next one loads, instead of blanking <main>. */}
        <ArrivedViaRandomContext value={fromRandom}>
          <Suspense fallback={null}>
            <PageErrorBoundary key={location.pathname}>
              <Outlet />
            </PageErrorBoundary>
          </Suspense>
        </ArrivedViaRandomContext>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <span className={styles.footerName}>Aqua Finder</span>
          <nav aria-label="Site" className={styles.footerNav}>
            <a href="/privacy" className={styles.footerLink}>
              <Icon name="shieldLock" size={16} />
              Privacy
            </a>
            <a href={LICENSE_URL} className={styles.footerLink}>
              <Icon name="license" size={16} />
              MIT License
            </a>
            <a href={SOURCE_REPO_URL} className={styles.footerLink}>
              <Icon name="github" size={16} />
              Source
            </a>
          </nav>
        </div>
        <p className={styles.disclaimer}>
          Aqua Finder is an unofficial tool, neither affiliated with nor endorsed by the aqua
          project.
        </p>
      </footer>
    </div>
  );
}
