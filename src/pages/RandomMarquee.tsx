"use client";

import { Button } from "@funstack/ui/button";
import { type CSSProperties, Suspense, use, useId, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { packageUrl } from "../packages/commands.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";
import type { Package } from "../registry/types.ts";
import { shuffle } from "../random/shuffle.ts";
import styles from "./RandomMarquee.module.css";

/** Placeholder cards while the registry loads: enough to fill a wide screen. A UI choice. */
const PLACEHOLDERS = 8;

/**
 * Every package in a random order, moving right to left under the search box while nothing is
 * typed. Hovering, touching or focusing the cards stops them, and so does Pause.
 */
export function RandomMarquee() {
  const [paused, setPaused] = useState(false);
  const headingId = useId();
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          Random picks
        </h2>
        {/* The icon stays put; both words share one grid cell, the idle one hidden, so the cell
            keeps the wider word's width and the shorter one sits centred in it. Hidden text is
            left out of the button's name. */}
        <Button className={styles.toggle} action={() => setPaused((p) => !p)}>
          <Icon name={paused ? "play" : "pause"} size={14} />
          <span className={styles.toggleWords}>
            <span hidden={paused || undefined}>Pause</span>
            <span hidden={!paused || undefined}>Play</span>
          </span>
        </Button>
      </div>
      <Suspense fallback={<Placeholders />}>
        <Cards paused={paused} />
      </Suspense>
    </section>
  );
}

/** Identical empty cards moving at the cards' speed, so the hand-off keeps the same motion. */
function Placeholders() {
  return (
    <div className={styles.viewport}>
      <span className={styles.srOnly} role="status">
        Loading random picks…
      </span>
      <div className={`${styles.track} ${styles.placeholderTrack}`} aria-hidden="true">
        {Array.from({ length: PLACEHOLDERS }, (_, i) => (
          <div key={i} className={`${styles.card} ${styles.placeholder}`}>
            <span className={styles.bar} />
            <span className={`${styles.bar} ${styles.barShort}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Waits for the whole registry, so early (alphabetical) batches aren't favoured, then shuffles it
 * once for this visit. The list is one Tab stop (a roving tabindex): ←/→, Home and End move
 * between cards, and Tab leaves.
 */
function Cards({ paused }: { paused: boolean }) {
  const all = use(useRegistry().complete);
  const [order] = useState(() => shuffle(all));
  const [active, setActive] = useState(0);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);

  const KEYS: Record<string, (i: number) => number> = {
    ArrowRight: (i) => i + 1,
    ArrowLeft: (i) => i - 1,
    Home: () => 0,
    End: () => order.length - 1,
  };

  return (
    <div className={styles.viewport} data-paused={paused || undefined}>
      <ul
        className={styles.track}
        style={{ "--count": order.length } as CSSProperties}
        onKeyDown={(e) => {
          const step = KEYS[e.key];
          if (!step) return;
          e.preventDefault();
          const next = Math.max(0, Math.min(order.length - 1, step(active)));
          setActive(next);
          links.current[next]?.focus();
        }}
      >
        {order.map((pkg, i) => (
          <Card
            key={pkg.name}
            pkg={pkg}
            tabStop={i === active}
            linkRef={(el) => {
              links.current[i] = el;
            }}
            onFocus={() => setActive(i)}
          />
        ))}
      </ul>
    </div>
  );
}

function Card({
  pkg,
  tabStop,
  linkRef,
  onFocus,
}: {
  pkg: Package;
  tabStop: boolean;
  linkRef: (el: HTMLAnchorElement | null) => void;
  onFocus: () => void;
}) {
  return (
    <li className={styles.card}>
      <a
        ref={linkRef}
        href={packageUrl(pkg.name)}
        className={styles.name}
        tabIndex={tabStop ? 0 : -1}
        onFocus={onFocus}
      >
        {pkg.name}
      </a>
      {pkg.description && <span className={styles.description}>{pkg.description}</span>}
    </li>
  );
}
