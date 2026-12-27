"use client";

import { useSearchParams, type RouteComponentProps } from "@funstack/router";
import { useDeferredValue, useState } from "react";
import { CopyButton } from "../components/CopyButton.tsx";
import { Highlight } from "../components/Highlight.tsx";
import { Icon } from "../components/Icon.tsx";
import { LoadStatus } from "../components/LoadStatus.tsx";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { aquaGenerateCommand, packageUrl } from "../packages/commands.ts";
import { emptyResultMessage } from "../packages/emptyResultMessage.ts";
import { useGenerateFlags } from "../packages/generateFlags.ts";
import { REGISTRY_CONTRIBUTING_URL } from "../registry/config.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import { highlightNameRanges, highlightRanges, type Range } from "../search/highlight.ts";
import { searchPackages } from "../search/search.ts";
import { RandomMarquee } from "./RandomMarquee.tsx";
import styles from "./HomePage.module.css";

const numberFormat = new Intl.NumberFormat("en-US");

function ResultRow({
  pkg,
  command,
  nameRanges,
  descriptionRanges,
}: {
  pkg: Package;
  command: string;
  /** Where the query matches the shown name and description; computed by SearchResults. */
  nameRanges: readonly Range[];
  descriptionRanges: readonly Range[];
}) {
  return (
    <li className={styles.row}>
      <div className={styles.rowText}>
        <a href={packageUrl(pkg.name)} className={styles.name}>
          <Highlight text={pkg.name} ranges={nameRanges} />
        </a>
        {pkg.description && (
          <span className={styles.description}>
            <Highlight text={pkg.description} ranges={descriptionRanges} />
          </span>
        )}
      </div>
      <CopyButton text={command} ariaLabel={`Copy aqua generate command for ${pkg.name}`}>
        <code>aqua generate</code>
      </CopyButton>
    </li>
  );
}

/** The query lives in this history entry's state, so Back restores it. */
export type HomeState = { q: string };

export function HomePage({
  state,
  setStateSync,
}: RouteComponentProps<Record<string, never>, HomeState>) {
  const [searchParams] = useSearchParams();
  // `?q=` is read for links such as the detail page's "search for it"; typing does not
  // rewrite the URL, because a navigation per keystroke resets focus (Navigation API focusReset).
  const [query, setQuery] = useState(() => state?.q ?? searchParams.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);

  return (
    <RegistryGate>
      <div className={styles.page}>
        <div className={styles.hero}>
          {/* The count rises as the registry streams in; no other page shows it. */}
          <div className={styles.titleRow}>
            <h1 className={styles.title}>
              Is it in <span className={styles.aqua}>aqua</span>?
            </h1>
            <span className={styles.count}>
              <LoadStatus />
            </span>
          </div>
          <label htmlFor="q" className={styles.label}>
            Search by name, command or keyword.
          </label>
        </div>
        <div className={styles.searchField}>
          <span className={styles.searchIcon}>
            <Icon name="search" size={20} />
          </span>
          <input
            id="q"
            type="search"
            className={styles.search}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              const q = e.target.value;
              setQuery(q);
              setStateSync({ q });
            }}
          />
        </div>
        {/* The pending dimming lives out here: SearchResults only receives the deferred query, so
            the urgent render of a keystroke reuses its cached element and never re-runs the search. */}
        <div
          className={
            query !== deferredQuery ? `${styles.resultsArea} ${styles.stale}` : styles.resultsArea
          }
        >
          <SearchResults query={deferredQuery} />
        </div>
        {/* Random picks while nothing is typed. It goes by the deferred query, like the results,
            so the first keystroke's urgent render doesn't tear down thousands of cards. */}
        {deferredQuery.trim() === "" && <RandomMarquee />}
      </div>
    </RegistryGate>
  );
}

function SearchResults({ query }: { query: string }) {
  const { packages, status } = useRegistry();
  const [flags] = useGenerateFlags();
  if (query.trim() === "") return null;
  const results = searchPackages(packages, query);
  const done = status === "done";
  if (results.length > 0) {
    return (
      <ul className={styles.results}>
        {/* Highlights only where the query matches what the row shows: a row found through a
            command, alias or search word alone gets no marks. Computed here, in the deferred
            render, like the search itself. */}
        {results.map((pkg) => (
          <ResultRow
            key={pkg.name}
            pkg={pkg}
            command={aquaGenerateCommand(pkg.name, flags)}
            nameRanges={highlightNameRanges(pkg.name, query)}
            descriptionRanges={highlightRanges(pkg.description ?? "", query)}
          />
        ))}
      </ul>
    );
  }
  return (
    <div className={done ? `${styles.empty} ${styles.emptyDone}` : styles.empty} role="status">
      {done ? (
        <strong>{emptyResultMessage(true, packages.length)}</strong>
      ) : (
        emptyResultMessage(false, packages.length)
      )}
      {done && (
        <span className={`${styles.emptySub} tabular`}>
          Checked all {numberFormat.format(packages.length)} packages.
        </span>
      )}
      {done && (
        <span className={styles.emptySub}>
          Want it in aqua?{" "}
          <a href={REGISTRY_CONTRIBUTING_URL}>Learn how to add a package to aqua-registry</a>.
        </span>
      )}
    </div>
  );
}
