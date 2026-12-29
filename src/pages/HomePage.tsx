"use client";

import { useSearchParams, type RouteComponentProps } from "@funstack/router";
import { Button } from "@funstack/ui/button";
import { useDeferredValue, useState } from "react";
import { Highlight } from "../components/Highlight.tsx";
import { Icon } from "../components/Icon.tsx";
import { LoadStatus } from "../components/LoadStatus.tsx";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { packageUrl } from "../packages/commands.ts";
import { emptyResultMessage } from "../packages/emptyResultMessage.ts";
import { REGISTRY_CONTRIBUTING_URL } from "../registry/config.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import { highlightNameRanges, highlightRanges, type Range } from "../search/highlight.ts";
import { RESULT_LIMIT, searchPackages } from "../search/search.ts";
import { RandomMarquee } from "./RandomMarquee.tsx";
import styles from "./HomePage.module.css";

const numberFormat = new Intl.NumberFormat("en-US");

/**
 * One result: the name is the link, stretched over the whole row, so the row opens the package
 * from anywhere while the link's name stays the package name. Under the description, the
 * commands the newest version installs, which also shows why a row found by its command matched.
 */
function ResultRow({
  pkg,
  commands,
  nameRanges,
  descriptionRanges,
  commandRanges,
}: {
  pkg: Package;
  /** The newest version's commands, space-separated, as the row shows them. */
  commands: string;
  /** Where the query matches the shown name and description; computed by SearchResults. */
  nameRanges: readonly Range[];
  descriptionRanges: readonly Range[];
  commandRanges: readonly Range[];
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
        <span className={styles.commands}>
          <Icon name="terminal" size={14} />
          <code>
            <Highlight text={commands} ranges={commandRanges} />
          </code>
        </span>
      </div>
      <Icon name="chevronRight" />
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
            Search for your favorite CLI tools and manage them with aqua, mise, or pnpm.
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

export function SearchResults({ query }: { query: string }) {
  const { packages, status } = useRegistry();
  // How many results show, for the query it was set for: a new query starts again from
  // RESULT_LIMIT, derived during render rather than reset in an effect.
  const [shown, setShown] = useState({ query, count: RESULT_LIMIT });
  if (query.trim() === "") return null;
  const results = searchPackages(packages, query);
  const count = shown.query === query ? shown.count : RESULT_LIMIT;
  const visible = results.slice(0, count);
  const more = Math.min(results.length - visible.length, RESULT_LIMIT);
  const done = status === "done";
  if (results.length > 0) {
    return (
      <ul className={styles.results}>
        {/* Highlights only where the query matches what the row shows: name, description and
            the newest version's commands; a row found through an alias or search word alone, or
            an older version's command, gets no marks. Computed here, in the deferred render, like
            the search itself. */}
        {visible.map((pkg) => {
          const commands = pkg.latestCommands.join(" ");
          return (
            <ResultRow
              key={pkg.name}
              pkg={pkg}
              commands={commands}
              nameRanges={highlightNameRanges(pkg.name, query)}
              descriptionRanges={highlightRanges(pkg.description ?? "", query)}
              commandRanges={highlightRanges(commands, query)}
            />
          );
        })}
        {more > 0 && (
          <li className={styles.moreRow}>
            <Button
              className={styles.more}
              action={() => setShown({ query, count: count + RESULT_LIMIT })}
            >
              <Icon name="chevronDown" size={18} />
              Show {more} more ({numberFormat.format(results.length)} {done ? "total" : "so far"})
            </Button>
          </li>
        )}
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
