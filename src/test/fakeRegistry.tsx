import { createContext, use, type ReactNode } from "react";
import type { Registry } from "../registry/RegistryProvider.tsx";

/**
 * Stands in for `../registry/RegistryProvider.tsx` in component tests:
 *
 *     vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));
 *
 * Components keep calling `useRegistry`, but the value comes from `<FakeRegistryProvider>`, so a
 * test can render any snapshot (including ones the real store only passes through briefly).
 */
const FakeRegistryContext = createContext<Registry | null>(null);

export function FakeRegistryProvider({
  value,
  children,
}: {
  value: Registry;
  children: ReactNode;
}) {
  return <FakeRegistryContext value={value}>{children}</FakeRegistryContext>;
}

export function useRegistry(): Registry {
  const registry = use(FakeRegistryContext);
  if (!registry) throw new Error("useRegistry must be used inside <FakeRegistryProvider>");
  return registry;
}

/** A registry value; by default still loading with nothing loaded and no failure. */
export function fakeRegistry(overrides: Partial<Registry> = {}): Registry {
  const complete = new Promise<never>(() => {});
  return {
    packages: [],
    status: "loading",
    error: null,
    complete,
    retry: () => {},
    isLoadFailure: () => false,
    ...overrides,
  };
}

// Fails typecheck when RegistryProvider gains a runtime export the fake lacks, so a component
// using it can't silently hit `undefined` through the module mock.
type RealExports = typeof import("../registry/RegistryProvider.tsx");
type FakeExports = typeof import("./fakeRegistry.tsx");
type AssertNone<T extends never> = T;
export type ExportsMissingFromFake = AssertNone<
  Exclude<keyof RealExports, keyof FakeExports | "RegistryProvider">
>;
