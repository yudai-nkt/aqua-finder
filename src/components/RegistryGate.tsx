"use client";

import { Button } from "@funstack/ui/button";
import type { ReactNode } from "react";
import { registryErrorDetail } from "../registry/errorMessage.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import styles from "../pages/Layout.module.css";
import { ErrorBox } from "./ErrorBox.tsx";

/**
 * Shows a retryable box instead of `children` when the registry fails to load. Wraps only the
 * pages that need the registry, so the others stay readable while GitHub is unreachable.
 */
export function RegistryGate({ children }: { children: ReactNode }) {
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
  return children;
}
