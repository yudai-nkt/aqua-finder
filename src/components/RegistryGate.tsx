"use client";

import { Button } from "@funstack/ui/button";
import { Component, type ReactNode } from "react";
import { registryErrorDetail } from "../registry/errorMessage.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import styles from "../pages/Layout.module.css";
import { ErrorBox } from "./ErrorBox.tsx";

/**
 * Shows a retryable box instead of `children` when the registry fails to load. Wraps only the
 * pages that need the registry, so the others stay readable while GitHub is unreachable.
 */
export function RegistryGate({ children }: { children: ReactNode }) {
  const { status, packages, error, complete, retry, isLoadFailure } = useRegistry();
  const box = (failure: unknown) => (
    <ErrorBox
      title="Couldn't load the registry."
      detail={registryErrorDetail(failure, packages.length)}
    >
      <Button className={styles.retry} action={retry}>
        Retry
      </Button>
    </ErrorBox>
  );
  if (status === "error") return box(error);
  return (
    <LoadFailureBoundary attempt={complete} isLoadFailure={isLoadFailure} fallback={box}>
      {children}
    </LoadFailureBoundary>
  );
}

type BoundaryProps = {
  /** The current attempt; a new one (after Retry) clears a caught failure. */
  attempt: Promise<unknown>;
  isLoadFailure: (error: unknown) => boolean;
  fallback: (error: unknown) => ReactNode;
  children: ReactNode;
};
type BoundaryState = { attempt: Promise<unknown>; caught: { error: unknown } | null };

/**
 * Catches the registry load failure when a child reads the rejected `complete` (via `use`) before
 * the "error" status has reached React, e.g. during an in-flight transition still rendering the
 * "loading" snapshot. Any other error is rethrown to the page's own error boundary.
 */
class LoadFailureBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { attempt: this.props.attempt, caught: null };
  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { caught: { error } };
  }
  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState) {
    return props.attempt === state.attempt ? null : { attempt: props.attempt, caught: null };
  }
  render() {
    const { caught } = this.state;
    if (!caught) return this.props.children;
    if (!this.props.isLoadFailure(caught.error)) throw caught.error;
    return this.props.fallback(caught.error);
  }
}
