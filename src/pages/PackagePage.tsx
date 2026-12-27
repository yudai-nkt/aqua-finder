"use client";

import type { RouteComponentProps } from "@funstack/router";
import { Suspense, use, useEffect, useId, useRef, useState } from "react";
import { Button } from "@funstack/ui/button";
import { Popover } from "@funstack/ui/popover";
import { InstallCommand } from "../components/InstallCommand.tsx";
import { Icon } from "../components/Icon.tsx";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { packageUrl } from "../packages/commands.ts";
import { installTypeInfo } from "../packages/installType.ts";
import { ownerIndex, ownerOf } from "../packages/owner.ts";
import { decodePackageName } from "../packages/packageName.ts";
import { ALL_ARCHES, ALL_OSES, isSupported, type Os } from "../packages/platforms.ts";
import { resolvePackage } from "../packages/resolve.ts";
import { useArrivedViaRandom } from "../random/arrivedViaRandom.ts";
import { registryFileUrl } from "../registry/config.ts";
import { latestVersions } from "../registry/latestVersion.ts";
import { packageFiles } from "../registry/packageFile.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import { VERIFICATION_METHODS, type Package, type VerificationMethod } from "../registry/types.ts";
import notFoundStyles from "./NotFound.module.css";
import styles from "./PackagePage.module.css";

const OS_LABEL: Record<Os, string> = { darwin: "macOS", linux: "Linux", windows: "Windows" };

function linkText(link: string): string {
  try {
    return new URL(link).host + new URL(link).pathname.replace(/\/$/, "");
  } catch {
    return link;
  }
}

export function PackagePage({ params }: RouteComponentProps<{ name: string }>) {
  const name = decodePackageName(params.name);
  return (
    <RegistryGate>
      <Suspense fallback={<p>Loading…</p>}>
        <PackageResolver name={name} />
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
function PackageResolver({ name }: { name: string }) {
  const { packages, status, complete } = useRegistry();
  let resolved = resolvePackage(packages, status === "done", name);
  if (resolved.kind === "pending") {
    const own = use(packageFiles.get(name));
    // A miss (404, network error, no matching entry) is not "not found": aliases and some names
    // have no file of their own, so the whole registry decides, as before.
    resolved = own ? { kind: "found", pkg: own } : resolvePackage(use(complete), true, name);
  }
  if (resolved.kind === "found") return <PackageDetail pkg={resolved.pkg} />;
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

function PackageDetail({ pkg }: { pkg: Package }) {
  const fromRandom = useArrivedViaRandom();
  return (
    <article className={styles.page}>
      <div className={styles.heading}>
        {fromRandom && <span className={styles.eyebrow}>Random pick</span>}
        <PackageTitle name={pkg.name} latestVersion={latestVersions.get(pkg.name)} />
        {pkg.description && <p className={styles.description}>{pkg.description}</p>}
        <Aliases aliases={pkg.aliases} />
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
      <Verification methods={pkg.verification} />
      <SupportMatrix envs={pkg.supportedEnvs} />
      {/* A future GitHub-derived section goes here, in its own Suspense boundary (spec §7.4). */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Add it to your project</h2>
        <InstallCommand pkg={pkg} />
      </section>
      <Suspense fallback={null}>
        <MoreFromOwner name={pkg.name} />
      </Suspense>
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

const VERIFICATION: Record<VerificationMethod, { label: string; href: string; about: string }> = {
  checksum: {
    label: "Checksum",
    href: `${SECURITY_DOCS}/checksum/`,
    about:
      "A checksum is a fingerprint of a file. aqua compares each download with the checksum it expects, so a corrupted or swapped file is rejected.",
  },
  cosign: {
    label: "Cosign",
    href: `${SECURITY_DOCS}/cosign-slsa/#verify-packages-with-cosign`,
    about:
      "Cosign, part of Sigstore, signs a release's files, usually its checksum list, either with the project's private key or keylessly, with a short-lived certificate issued to the OIDC identity of the CI workflow that built them. aqua checks that signature against the key or identity aqua-registry expects; a signed checksum list is checked only when checksum verification is on.",
  },
  slsa_provenance: {
    label: "SLSA provenance",
    href: `${SECURITY_DOCS}/cosign-slsa/#verify-packages-with-slsa-verifier`,
    about:
      "A signed record, made by the build system, of which repository, commit and workflow built the file. aqua checks it with slsa-verifier, so a file built anywhere else is rejected.",
  },
  github_artifact_attestations: {
    label: "Artifact Attestations",
    href: `${SECURITY_DOCS}/github-artifact-attestations/`,
    about:
      "GitHub's signed record that a file, a release asset or its checksum list, was built in GitHub Actions by the workflow aqua-registry expects. aqua checks it, so a file built anywhere else is rejected.",
  },
  minisign: {
    label: "Minisign",
    href: `${SECURITY_DOCS}/minisign/`,
    about:
      "A lightweight signing tool. The project signs its release files, or only their checksum list, with its private key, and aqua checks the signature against the project's public key recorded in aqua-registry.",
  },
};

/**
 * Every verification method aqua supports, each marked configured (enabled in the newest
 * version's settings) or not. The state is in the text (visually hidden) and the icon, not only
 * the color. Each badge opens a popover saying what the method is, with a link to aqua's docs.
 * The popovers are JS-free (no open props), so they work before hydration.
 */
export function Verification({ methods }: { methods: VerificationMethod[] }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Supply chain security</h2>
      <ul className={styles.chips}>
        {VERIFICATION_METHODS.map((method) => {
          const configured = methods.includes(method);
          const { label, href, about } = VERIFICATION[method];
          return (
            <li key={method}>
              <Popover.Root>
                <Popover.Trigger
                  className={`${styles.pill} ${styles.pillButton} ${configured ? "" : styles.pillOff}`}
                >
                  <Icon name={configured ? "shieldCheck" : "shieldOff"} size={16} />
                  {/* The whole name in one hidden span: a hidden span after the visible label
                      gets a space before it in Chromium's name ("Cosign : configured"). */}
                  <span aria-hidden="true">{label}</span>
                  <span className={styles.srOnly}>
                    {`${label}: ${configured ? "configured" : "not configured"}`}
                  </span>
                </Popover.Trigger>
                <Popover.Popup side={null} initialFocus="h3" className={styles.methodPopup}>
                  <Popover.Title render={<h3 tabIndex={-1} />} className={styles.methodTitle}>
                    {label}
                  </Popover.Title>
                  {/* The state, the text and any tip together are the dialog's description, so
                      they are announced on open: focus lands on the docs link, after them. */}
                  <Popover.Description render={<div />} className={styles.methodBody}>
                    <p className={styles.methodState}>
                      {configured
                        ? "Configured for this package."
                        : "Not configured for this package."}
                    </p>
                    <p>{about}</p>
                    {method === "checksum" && <ChecksumSource configured={configured} />}
                  </Popover.Description>
                  <a href={href}>aqua's docs on {label}</a>
                </Popover.Popup>
              </Popover.Root>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Where aqua's expected checksum comes from, and that none of it runs until checksum
 * verification is on: aqua leaves it off by default (aquaproj.github.io, checksum docs).
 */
function ChecksumSource({ configured }: { configured: boolean }) {
  return (
    <>
      <p>
        {configured
          ? "aqua takes the expected checksums from the list the project publishes."
          : "The project publishes no checksum list aqua reads, so aqua takes the first download's checksum as the expected one."}
      </p>
      <p>
        aqua checks checksums only when checksum verification is on (
        <code>checksum.enabled: true</code> in aqua.yaml).
      </p>
    </>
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

export function RegistryFacts({ pkg }: { pkg: Package }) {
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

/**
 * The name, with the latest version from the package's pkg.yaml (see `parseLatestVersion`) beside
 * it. Only the badge waits for that request; it shows nothing until it answers, or when there is
 * no version. On phones the badge gets its own line, kept empty until then, so the page below does
 * not shift when it arrives. On wider screens it sits beside the name and shifts nothing unless a
 * long name makes it wrap.
 */
export function PackageTitle({
  name,
  latestVersion,
}: {
  name: string;
  latestVersion: Promise<string | null>;
}) {
  return (
    <div className={styles.titleRow}>
      {/* The parts are inline-blocks, which Chrome joins with a space when it names the heading
          ("owner/ name"), so the label gives the name as it is written. */}
      <h1 className={styles.title} aria-label={name}>
        {name.split("/").map((part, i, parts) => (
          // Each part moves to the next line whole, so a narrow screen breaks after a slash, not at
          // a hyphen inside the owner or the name.
          <span key={i} className={styles.titlePart}>
            {i < parts.length - 1 ? `${part}/` : part}
          </span>
        ))}
      </h1>
      <span className={styles.badgeSlot}>
        <Suspense fallback={null}>
          <LatestVersionBadge version={latestVersion} />
        </Suspense>
      </span>
    </div>
  );
}

function LatestVersionBadge({ version }: { version: Promise<string | null> }) {
  const latest = use(version);
  if (!latest) return null;
  return (
    <span className={styles.versionBadge}>
      <Icon name="versions" size={16} />
      <span className={styles.srOnly}>Latest version </span>
      <code>{latest}</code>
    </span>
  );
}

/**
 * An owner's other packages show in full up to this many (three rows of two on desktop). Beyond
 * it, the last place goes to "Show all", so the grid stays whole and the button adds no row.
 */
const RELATED_SHOWN = 6;

/**
 * The other packages whose names share this one's owner (see `ownerOf`), last on the page. It
 * needs the whole registry, so on a direct load it appears once the registry has finished; being
 * last, nothing below it moves when it does. Descriptions stay, since they are what invites a
 * click; the names drop the owner, which the heading already says.
 */
export function MoreFromOwner({ name }: { name: string }) {
  const { complete } = useRegistry();
  const others = ownerIndex.others(use(complete), name);
  const owner = ownerOf(name);
  if (others.length === 0 || owner === null) return null;
  // Keyed by owner, so another owner's list always starts collapsed. Layout already remounts each
  // page by path; this keeps that true here even if the page is ever reused across packages.
  return <OwnerPackages key={owner} owner={owner} others={others} />;
}

function OwnerPackages({ owner, others }: { owner: string; others: Package[] }) {
  const [expanded, setExpanded] = useState(false);
  const firstRevealed = useRef<HTMLAnchorElement>(null);
  const headingId = useId();
  // Showing all removes the button; hand focus to the first card it revealed, not the page.
  useEffect(() => {
    if (expanded) firstRevealed.current?.focus();
  }, [expanded]);
  const collapsed = !expanded && others.length > RELATED_SHOWN;
  const shown = collapsed ? others.slice(0, RELATED_SHOWN - 1) : others;
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.sectionTitle}>
        More from <code>{owner}</code>
      </h2>
      <ul className={styles.related}>
        {shown.map((pkg, i) => (
          <li key={pkg.name} className={styles.relatedItem}>
            <a
              ref={i === RELATED_SHOWN - 1 ? firstRevealed : undefined}
              href={packageUrl(pkg.name)}
              className={styles.relatedName}
            >
              {pkg.name.slice(owner.length + 1)}
            </a>
            {pkg.description && (
              <span className={styles.relatedDescription}>{pkg.description}</span>
            )}
          </li>
        ))}
        {collapsed && (
          <li className={styles.relatedMore}>
            <Button className={styles.showAll} action={() => setExpanded(true)}>
              <span>Show all {others.length}</span>
              {/* Two lines on screen; one phrase when read aloud. */}
              <span className={styles.srOnly}>, </span>
              <span className={styles.relatedDescription}>{others.length - shown.length} more</span>
            </Button>
          </li>
        )}
      </ul>
    </section>
  );
}
