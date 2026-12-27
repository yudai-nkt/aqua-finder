"use client";

import { useRegistry } from "../registry/RegistryProvider.tsx";

const numberFormat = new Intl.NumberFormat("en-US");

export function LoadStatus() {
  const { packages, status } = useRegistry();
  const count = numberFormat.format(packages.length);
  // No "Loading…": the count rising as the registry streams in already shows it, and the extra
  // word pushed the count under Home's heading on a phone.
  if (status === "error") return null;
  return <span className="tabular">{count} packages</span>;
}
