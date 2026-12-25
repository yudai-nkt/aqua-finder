"use client";

import type { RouteComponentProps } from "@funstack/router";
import { Suspense, use } from "react";
import { GenerateCommand } from "../components/GenerateCommand.tsx";
import { Icon } from "../components/Icon.tsx";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { installTypeInfo } from "../packages/installType.ts";
import { decodePackageName } from "../packages/packageName.ts";
import { ALL_ARCHES, ALL_OSES, isSupported, type Os } from "../packages/platforms.ts";
import { resolvePackage } from "../packages/resolve.ts";
import { registryFileUrl } from "../registry/config.ts";
import { packageFiles } from "../registry/packageFile.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import notFoundStyles from "./NotFound.module.css";
import styles from "./PackagePage.module.css";

/** Set by the /random route when it navigates here. */
export type PackageRouteState = { arrivedVia?: "random" };

const OS_LABEL: Record<Os, string> = { darwin: "macOS", linux: "Linux", windows: "Windows" };

function linkText(link: string): string {
  try {
    return new URL(link).host + new URL(link).pathname.replace(/\/$/, "");
  } catch {
    return link;
  }
}

export function PackagePage({
  params,
  state,
}: RouteComponentProps<{ name: string }, PackageRouteState>) {
  const name = decodePackageName(params.name);
  return (
    <RegistryGate>
      <Suspense fallback={<p>Loading…</p>}>
        <PackageResolver name={name} fromRandom={state?.arrivedVia === "random"} />
      </Suspense>
    </RegistryGate>
  );
}

function PackageResolver({ name, fromRandom }: { name: string; fromRandom: boolean }) {
  const { packages, status } = useRegistry();
  const resolved = resolvePackage(packages, status === "done", name);
  if (resolved.kind === "found")
    return <PackageDetail pkg={resolved.pkg} fromRandom={fromRandom} />;
  if (resolved.kind === "pending") return <ResolveAfterLoad name={name} fromRandom={fromRandom} />;
  return <NotFound name={name} />;
}

/**
 * Not streamed in yet: first wait for the package's own (small) file, then, if that misses, for
 * the whole registry. Meanwhile PackageResolver re-renders with each streamed snapshot, so
 * whichever has the package first renders it.
 */
function ResolveAfterLoad({ name, fromRandom }: { name: string; fromRandom: boolean }) {
  const { complete } = useRegistry();
  const own = use(packageFiles.get(name));
  if (own) return <PackageDetail pkg={own} fromRandom={fromRandom} />;
  // A miss (404, network error, no matching entry) is not "not found": aliases and some names
  // have no file of their own, so the whole registry decides, as before.
  const resolved = resolvePackage(use(complete), true, name);
  if (resolved.kind === "found")
    return <PackageDetail pkg={resolved.pkg} fromRandom={fromRandom} />;
  return <NotFound name={name} />;
}

function NotFound({ name }: { name: string }) {
  return (
    <div className={notFoundStyles.notFound} role="status">
      <strong>
        <code>{name}</code> is not in aqua-registry.
      </strong>
      <a href={`/?q=${encodeURIComponent(name.split("/").at(-1) ?? name)}`}>
        Search for similar packages
      </a>
    </div>
  );
}

function PackageDetail({ pkg, fromRandom }: { pkg: Package; fromRandom: boolean }) {
  return (
    <article className={styles.page}>
      <div className={styles.heading}>
        {fromRandom && <span className={styles.eyebrow}>Random pick</span>}
        <h1 className={styles.title}>{pkg.name}</h1>
        {pkg.description && <p className={styles.description}>{pkg.description}</p>}
        {fromRandom && (
          <a href="/random" className={styles.pullAgain}>
            <Icon name="dice" />
            Pull again
          </a>
        )}
      </div>
      <div className={styles.facts}>
        <RegistryFacts pkg={pkg} />
        <a href={registryFileUrl(pkg.name)} className={styles.definition}>
          <Icon name="fileCode" size={15} />
          <span>
            Registry definition: <code>pkgs/{pkg.name}/registry.yaml</code>
          </span>
        </a>
      </div>
      <SupportMatrix envs={pkg.supportedEnvs} />
      {/* A future GitHub-derived section goes here, in its own Suspense boundary (spec §7.4). */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Add it to your project</h2>
        <GenerateCommand name={pkg.name} />
      </section>
    </article>
  );
}

/** Supported OS/arch combinations as a matrix; every cell says supported or not in text too. */
function SupportMatrix({ envs }: { envs: string[] | null }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Supported environments</h2>
      <div className={styles.tableBox}>
        <table className={`${styles.table} ${styles.matrix}`}>
          <thead>
            <tr>
              <th scope="col">
                <span className={styles.srOnly}>Architecture</span>
              </th>
              {ALL_OSES.map((os) => (
                <th key={os} scope="col">
                  {OS_LABEL[os]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALL_ARCHES.map((arch) => (
              <tr key={arch}>
                <th scope="row">
                  <code>{arch}</code>
                </th>
                {ALL_OSES.map((os) =>
                  isSupported(envs, os, arch) ? (
                    <td key={os} className={styles.yes}>
                      <Icon name="check" />
                      <span className={styles.srOnly}>supported</span>
                    </td>
                  ) : (
                    <td key={os} className={styles.no}>
                      <Icon name="cross" />
                      <span className={styles.srOnly}>not supported</span>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RegistryFacts({ pkg }: { pkg: Package }) {
  const install = installTypeInfo(pkg.type);
  return (
    <div className={styles.tableBox}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Repository</th>
            <th scope="col">Install type</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div className={styles.cellStack}>
                {pkg.repo ? (
                  <span className={styles.cellRow}>
                    <Icon name="github" />
                    <a href={`https://github.com/${pkg.repo.owner}/${pkg.repo.name}`}>
                      {pkg.repo.owner}/{pkg.repo.name}
                    </a>
                  </span>
                ) : (
                  !pkg.link && <span>—</span>
                )}
                {pkg.link && <a href={pkg.link}>{linkText(pkg.link)}</a>}
              </div>
            </td>
            <td>
              <span className={styles.pill}>
                <Icon name={install.icon} size={16} />
                {install.label}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
