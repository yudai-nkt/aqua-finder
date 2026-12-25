"use client";

import { useLocation, type RouteComponentProps } from "@funstack/router";
import { Suspense, use, useEffect } from "react";
import { GenerateCommand } from "../components/GenerateCommand.tsx";
import { Icon } from "../components/Icon.tsx";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { installTypeInfo } from "../packages/installType.ts";
import { decodePackageName } from "../packages/packageName.ts";
import { ALL_ARCHES, ALL_OSES, isSupported, type Os } from "../packages/platforms.ts";
import { resolvePackage } from "../packages/resolve.ts";
import { isFromRandom } from "../random/navigateFromRandom.ts";
import { registryFileUrl } from "../registry/config.ts";
import { latestVersions } from "../registry/latestVersion.ts";
import { packageFiles } from "../registry/packageFile.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import { VERIFICATION_METHODS, type Package, type VerificationMethod } from "../registry/types.ts";
import notFoundStyles from "./NotFound.module.css";
import styles from "./PackagePage.module.css";

/** This entry was opened by Random: kept in history so Back to it still offers "Pull again". */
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
  setStateSync,
  info,
}: RouteComponentProps<{ name: string }, PackageRouteState>) {
  const name = decodePackageName(params.name);
  const { entryId } = useLocation();
  const persisted = state?.arrivedVia === "random";
  const viaRandom = isFromRandom(info);
  // Random marks its navigation with ephemeral `info`, which is gone when this history entry is
  // revisited (Back/Forward, reload). Sync the mark into the entry's own state, the external
  // system here, so it outlives the navigation. Rendering already reads `info`, so this commit
  // shows "Pull again" without waiting for the write.
  // - setStateSync writes to whatever entry is current. A navigation that starts between this
  //   commit and the effect would get the mark (and lose its own state), so write only while the
  //   entry rendered here is still current; otherwise this entry simply goes unmarked.
  // - Without the `persisted` check the write re-renders with new state and loops forever. A
  //   re-run (StrictMode) rewrites the same mark.
  // - The router's docs say `info` lasts "only during the navigation", but the router keeps it
  //   until the next navigate event, through this write and any suspension. This relies on that;
  //   e2e/random.spec.ts guards it.
  useEffect(() => {
    if (viaRandom && !persisted && navigation.currentEntry?.id === entryId) {
      setStateSync({ arrivedVia: "random" });
    }
  }, [viaRandom, persisted, entryId, setStateSync]);
  const fromRandom = persisted || viaRandom;
  return (
    <RegistryGate>
      <Suspense fallback={<p>Loading…</p>}>
        <PackageResolver name={name} fromRandom={fromRandom} />
      </Suspense>
    </RegistryGate>
  );
}

/**
 * Renders the package from whichever source has it first. With each streamed snapshot this
 * re-renders, so the list wins as soon as it contains the package. Until then it suspends on the
 * package's own (small) file and, if that misses, on the whole registry. PackageDetail stays at one
 * position in the tree whichever source rendered it, so it is not remounted (focus, "Copied")
 * when the stream catches up.
 *
 * Intended, not reconciled further: the two sources are fetched separately from the same ref. If
 * the completed registry does not list a name its own file had (the ref moved in between), the
 * registry is authoritative and the page turns to "not in aqua-registry".
 */
function PackageResolver({ name, fromRandom }: { name: string; fromRandom: boolean }) {
  const { packages, status, complete } = useRegistry();
  let resolved = resolvePackage(packages, status === "done", name);
  if (resolved.kind === "pending") {
    const own = use(packageFiles.get(name));
    // A miss (404, network error, no matching entry) is not "not found": aliases and some names
    // have no file of their own, so the whole registry decides, as before.
    resolved = own ? { kind: "found", pkg: own } : resolvePackage(use(complete), true, name);
  }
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
        <Aliases aliases={pkg.aliases} />
        {fromRandom && (
          <a href="/random" className={styles.pullAgain}>
            <Icon name="dice" />
            Pull again
          </a>
        )}
      </div>
      <div className={styles.facts}>
        <RegistryFacts pkg={pkg} latestVersion={latestVersions.get(pkg.name)} />
        <a href={registryFileUrl(pkg.name)} className={styles.definition}>
          <Icon name="fileCode" size={15} />
          <span>
            Registry definition: <code>pkgs/{pkg.name}/registry.yaml</code>
          </span>
        </a>
      </div>
      <Verification methods={pkg.verification} />
      <SupportMatrix envs={pkg.supportedEnvs} />
      {/* A future GitHub-derived section goes here, in its own Suspense boundary (spec §7.4). */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Add it to your project</h2>
        <GenerateCommand name={pkg.name} />
      </section>
    </article>
  );
}

/** Other names the package answers to in aqua.yaml. Renders nothing when there are none. */
export function Aliases({ aliases }: { aliases: string[] }) {
  if (aliases.length === 0) return null;
  return (
    <p className={styles.aliases}>
      Also known as{" "}
      {aliases.map((alias, i) => (
        <span key={alias}>
          {i > 0 && ", "}
          <code>{alias}</code>
        </span>
      ))}
    </p>
  );
}

const SECURITY_DOCS = "https://aquaproj.github.io/docs/reference/security";

const VERIFICATION: Record<VerificationMethod, { label: string; href: string }> = {
  checksum: { label: "Checksum", href: `${SECURITY_DOCS}/checksum/` },
  cosign: { label: "Cosign", href: `${SECURITY_DOCS}/cosign-slsa/#verify-packages-with-cosign` },
  slsa_provenance: {
    label: "SLSA provenance",
    href: `${SECURITY_DOCS}/cosign-slsa/#verify-packages-with-slsa-verifier`,
  },
  github_artifact_attestations: {
    label: "Artifact Attestations",
    href: `${SECURITY_DOCS}/github-artifact-attestations/`,
  },
  minisign: { label: "Minisign", href: `${SECURITY_DOCS}/minisign/` },
};

/**
 * Every verification method aqua supports, each marked configured (enabled in the newest
 * version's settings) or not, and linked to aqua's docs on it either way. The state is in the
 * text (visually hidden) and the icon, not only the color.
 */
export function Verification({ methods }: { methods: VerificationMethod[] }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Verification</h2>
      <ul className={styles.chips}>
        {VERIFICATION_METHODS.map((method) => {
          const configured = methods.includes(method);
          return (
            <li key={method}>
              <a
                href={VERIFICATION[method].href}
                className={`${styles.pill} ${styles.pillLink} ${configured ? "" : styles.pillOff}`}
              >
                <Icon name={configured ? "shieldCheck" : "shieldOff"} size={16} />
                {/* The whole name in one hidden span: a hidden span after the visible label
                    gets a space before it in Chromium's name ("Cosign : configured"). */}
                <span aria-hidden="true">{VERIFICATION[method].label}</span>
                <span className={styles.srOnly}>
                  {`${VERIFICATION[method].label}: ${configured ? "configured" : "not configured"}`}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Supported OS/arch combinations as a matrix; every cell says supported or not in text too. */
export function SupportMatrix({ envs }: { envs: string[] | null }) {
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

/**
 * `latestVersion` is the version from the package's pkg.yaml (see `parseLatestVersion`). Only its
 * cell suspends on it, so the rest of the page never waits for that request.
 */
export function RegistryFacts({
  pkg,
  latestVersion,
}: {
  pkg: Package;
  latestVersion: Promise<string | null>;
}) {
  const install = installTypeInfo(pkg.type);
  return (
    <div className={styles.tableBox}>
      {/* Explicit roles: below 560px the table's display changes, which can drop table semantics
          in WebKit (VoiceOver on iPhone). */}
      <table className={`${styles.table} ${styles.factsTable}`} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">
              Repository
            </th>
            <th scope="col" role="columnheader">
              Latest version
            </th>
            <th scope="col" role="columnheader">
              Install type
            </th>
            <th scope="col" role="columnheader">
              Commands
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr role="row">
            <td data-label="Repository" role="cell">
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
            <td data-label="Latest version" role="cell">
              {/* Not "Loading…": that is the page-level fallback, which tests look for. */}
              <Suspense
                fallback={
                  <span className={styles.pending} aria-busy="true">
                    <span aria-hidden="true">…</span>
                    <span className={styles.srOnly}>Checking</span>
                  </span>
                }
              >
                <LatestVersion version={latestVersion} />
              </Suspense>
            </td>
            <td data-label="Install type" role="cell">
              <span className={styles.pill}>
                <Icon name={install.icon} size={16} />
                {install.label}
              </span>
            </td>
            {/* The newest version's commands (version_overrides can change them); search uses the
                union across versions. */}
            <td data-label="Commands" role="cell">
              <ul className={styles.chips}>
                {pkg.latestCommands.map((command) => (
                  <li key={command} className={styles.command}>
                    <code>{command}</code>
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function LatestVersion({ version }: { version: Promise<string | null> }) {
  const latest = use(version);
  if (latest) return <code className={styles.version}>{latest}</code>;
  return (
    <span>
      <span aria-hidden="true">—</span>
      <span className={styles.srOnly}>Unknown</span>
    </span>
  );
}
