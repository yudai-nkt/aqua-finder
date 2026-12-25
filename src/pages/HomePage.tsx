"use client";

import { useSearchParams, type RouteComponentProps } from "@funstack/router";
import { memo, useDeferredValue, useMemo, useState } from "react";
import { CopyButton } from "../components/CopyButton.tsx";
import { aquaGenerateCommand, packageUrl } from "../packages/commands.ts";
import { emptyResultMessage } from "../packages/emptyResultMessage.ts";
import { useGenerateFlags } from "../packages/generateFlags.ts";
import { REGISTRY_CONTRIBUTING_URL } from "../registry/config.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import { searchPackages } from "../search/search.ts";
import styles from "./HomePage.module.css";

const numberFormat = new Intl.NumberFormat("en-US");

const ResultRow = memo(function ResultRow({ pkg, command }: { pkg: Package; command: string }) {
  return (
    <li className={styles.row}>
      <div className={styles.rowText}>
        <a href={packageUrl(pkg.name)} className={styles.name}>
          {pkg.name}
        </a>
        {pkg.description && <span className={styles.description}>{pkg.description}</span>}
      </div>
      <CopyButton text={command} ariaLabel={`Copy aqua generate command for ${pkg.name}`}>
        <code>aqua generate</code>
      </CopyButton>
    </li>
  );
});

/** The query lives in this history entry's state, so Back restores it. */
export type HomeState = { q: string };

export function HomePage({
  state,
  setStateSync,
}: RouteComponentProps<Record<string, never>, HomeState>) {
  const { packages, status } = useRegistry();
  const [searchParams] = useSearchParams();
  // `?q=` is read for links such as the detail page's "search for it"; typing does not
  // rewrite the URL, because a navigation per keystroke resets focus (Navigation API focusReset).
  const [query, setQuery] = useState(() => state?.q ?? searchParams.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);
  const [flags] = useGenerateFlags();
  // Memoized so the urgent render for each keystroke (new query, old deferredQuery) skips the search.
  const results = useMemo(() => searchPackages(packages, deferredQuery), [packages, deferredQuery]);
  const done = status === "done";

  return (
    <div className={styles.page}>
      <label htmlFor="q" className={styles.label}>
        Is it in aqua? Search by name, command or keyword
      </label>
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
      {deferredQuery.trim() === "" ? null : results.length > 0 ? (
        <ul className={`${styles.results} ${query !== deferredQuery ? styles.stale : ""}`}>
          {results.map((pkg) => (
            <ResultRow key={pkg.name} pkg={pkg} command={aquaGenerateCommand(pkg.name, flags)} />
          ))}
        </ul>
      ) : (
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
      )}
    </div>
  );
}
