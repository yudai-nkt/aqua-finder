"use client";

import { useRegistry } from "../registry/RegistryProvider.tsx";

const numberFormat = new Intl.NumberFormat("en-US");

export function LoadStatus() {
  const { packages, status } = useRegistry();
  const count = numberFormat.format(packages.length);
  if (status === "loading") return <span className="tabular">Loading… {count} packages</span>;
  if (status === "done") return <span className="tabular">{count} packages</span>;
  return null;
}
