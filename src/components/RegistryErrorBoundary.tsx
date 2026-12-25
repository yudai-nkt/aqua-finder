"use client";

import { Button } from "@funstack/ui/button";
import { Component, type ReactNode } from "react";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import styles from "../pages/Layout.module.css";

const numberFormat = new Intl.NumberFormat("en-US");

function ErrorBox({ detail, onRetry }: { detail: string; onRetry: () => void }) {
  return (
    <div role="alert" className={styles.errorBox}>
      <strong className={styles.errorTitle}>Couldn't load the registry.</strong>
      <span className={styles.errorDetail}>{detail}</span>
      <Button className={styles.retry} action={onRetry}>
        Retry
      </Button>
    </div>
  );
}

class RenderErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { error: unknown }
> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorBox
          detail={String(this.state.error)}
          onRetry={() => {
            this.setState({ error: null });
            this.props.onRetry();
          }}
        />
      );
    }
    return this.props.children;
  }
}

/** Shows a retryable error box when the registry fails to load, or when a page throws. */
export function RegistryErrorBoundary({ children }: { children: ReactNode }) {
  const { status, packages, retry } = useRegistry();
  if (status === "error") {
    return (
      <ErrorBox
        detail={`The connection to raw.githubusercontent.com was interrupted after ${numberFormat.format(packages.length)} packages.`}
        onRetry={retry}
      />
    );
  }
  return <RenderErrorBoundary onRetry={retry}>{children}</RenderErrorBoundary>;
}
