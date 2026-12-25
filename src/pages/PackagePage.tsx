"use client";

import type { RouteComponentProps } from "@funstack/router";
import { Suspense, use } from "react";
import { GenerateCommand } from "../components/GenerateCommand.tsx";
import { Icon, type IconName } from "../components/Icon.tsx";
import { installTypeInfo } from "../packages/installType.ts";
import { decodePackageName } from "../packages/packageName.ts";
import { supportedPlatforms, type Os } from "../packages/platforms.ts";
import { resolvePackage } from "../packages/resolve.ts";
import { registryFileUrl } from "../registry/config.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import styles from "./PackagePage.module.css";

/** Set by the /random route when it navigates here. */
export type PackageRouteState = { arrivedVia?: "random" };

const OS_INFO: Record<Os, { label: string; icon: IconName }> = {
  darwin: { label: "macOS", icon: "apple" },
  linux: { label: "Linux", icon: "linux" },
  windows: { label: "Windows", icon: "windows" },
};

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
    <Suspense fallback={<p>Loading…</p>}>
      <PackageResolver name={name} fromRandom={state?.arrivedVia === "random"} />
    </Suspense>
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

/** Not streamed in yet: suspend until the whole registry has loaded, then decide. */
function ResolveAfterLoad({ name, fromRandom }: { name: string; fromRandom: boolean }) {
  const resolved = resolvePackage(use(useRegistry().complete), true, name);
  if (resolved.kind === "found")
    return <PackageDetail pkg={resolved.pkg} fromRandom={fromRandom} />;
  return <NotFound name={name} />;
}

function NotFound({ name }: { name: string }) {
  return (
    <div className={styles.notFound} role="status">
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
        <div className={styles.titleBlock}>
          {fromRandom && <span className={styles.eyebrow}>Random pick</span>}
          <h1 className={styles.title}>{pkg.name}</h1>
          {pkg.description && <p className={styles.description}>{pkg.description}</p>}
        </div>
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
      {/* A future GitHub-derived section goes here, in its own Suspense boundary (spec §7.4). */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Add it to your project</h2>
        <GenerateCommand name={pkg.name} />
      </section>
    </article>
  );
}

function RegistryFacts({ pkg }: { pkg: Package }) {
  const install = installTypeInfo(pkg.type);
  const platforms = supportedPlatforms(pkg.supportedEnvs);
  const allBothArches = platforms.every((p) => p.arches.length === 2);
  return (
    <div className={styles.tableBox}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Repository</th>
            <th scope="col">Install type</th>
            <th scope="col">Supported environments</th>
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
            <td>
              <span className={styles.platforms}>
                {platforms.map(({ os, arches }) => {
                  const limited = arches.length < 2;
                  const label = limited
                    ? `${OS_INFO[os].label} (${arches.join(", ")})`
                    : OS_INFO[os].label;
                  return (
                    <span key={os} className={styles.platform} title={label}>
                      <Icon name={OS_INFO[os].icon} size={20} label={label} />
                      {limited && <span className={styles.arches}>{arches.join(", ")}</span>}
                    </span>
                  );
                })}
                {allBothArches && <span className={styles.arches}>amd64 · arm64</span>}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
