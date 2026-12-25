"use client";

import { Button } from "@funstack/ui/button";
import { Component, type ReactNode } from "react";
import { registryErrorDetail } from "../registry/errorMessage.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import styles from "../pages/Layout.module.css";

function ErrorBox({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div role="alert" className={styles.errorBox}>
      <strong className={styles.errorTitle}>{title}</strong>
      <span className={styles.errorDetail}>{detail}</span>
      {children}
    </div>
  );
}

/** Catches render errors of one page. Keyed by location by the caller, so navigating away clears it. */
class PageErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorBox title="Something went wrong on this page." detail={String(this.state.error)}>
          <a href="/">Back to search</a>
        </ErrorBox>
      );
    }
    return this.props.children;
  }
}

/** Shows a retryable box when the registry fails to load; other page errors get a generic box. */
export function RegistryErrorBoundary({
  children,
  pageKey,
}: {
  children: ReactNode;
  pageKey: string;
}) {
  const { status, packages, error, retry } = useRegistry();
  if (status === "error") {
    return (
      <ErrorBox
        title="Couldn't load the registry."
        detail={registryErrorDetail(error, packages.length)}
      >
        <Button className={styles.retry} action={retry}>
          Retry
        </Button>
      </ErrorBox>
    );
  }
  return <PageErrorBoundary key={pageKey}>{children}</PageErrorBoundary>;
}
