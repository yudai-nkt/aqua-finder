"use client";

import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../styles/global.css";
import { Outlet, useLocation } from "@funstack/router";
import { Icon } from "../components/Icon.tsx";
import { LoadStatus } from "../components/LoadStatus.tsx";
import { RegistryErrorBoundary } from "../components/RegistryErrorBoundary.tsx";
import { REGISTRY_REF } from "../registry/config.ts";
import styles from "./Layout.module.css";

export function Layout() {
  const location = useLocation();
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <a href="/" className={styles.logo}>
          Aqua Explorer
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
        <span>
          registry: <code>{REGISTRY_REF}</code>
        </span>
        <LoadStatus />
      </footer>
    </div>
  );
}
