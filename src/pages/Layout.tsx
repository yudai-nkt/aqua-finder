"use client";

import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../styles/global.css";
import { Outlet, useLocation } from "@funstack/router";
import { Analytics } from "@vercel/analytics/react";
import { analyticsRoute, stripUrl } from "../analytics/analytics.ts";
import { Icon } from "../components/Icon.tsx";
import { LoadStatus } from "../components/LoadStatus.tsx";
import { RegistryErrorBoundary } from "../components/RegistryErrorBoundary.tsx";
import { REGISTRY_REF, SOURCE_REPO_URL } from "../registry/config.ts";
import styles from "./Layout.module.css";

export function Layout() {
  const location = useLocation();
  return (
    <div className={styles.shell}>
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
        <a href="/random" className={styles.randomLink}>
          <Icon name="dice" />
          Random
        </a>
      </header>
      <main className={styles.main}>
        <RegistryErrorBoundary pageKey={location.pathname}>
          <Outlet />
        </RegistryErrorBoundary>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerRow}>
          <span>
            registry: <code>{REGISTRY_REF}</code>
          </span>
          <LoadStatus />
          <nav aria-label="Site" className={styles.footerNav}>
            <a href="/privacy" className={styles.footerLink}>
              Privacy
            </a>
            <a href={SOURCE_REPO_URL} className={styles.footerLink}>
              <Icon name="github" size={15} />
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
