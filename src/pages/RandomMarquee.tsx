"use client";

import { Button } from "@funstack/ui/button";
import { type CSSProperties, Suspense, use, useId, useState } from "react";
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
      <Suspense fallback={<Placeholders paused={paused} />}>
        <Cards paused={paused} />
      </Suspense>
    </section>
  );
}

/** Identical empty cards moving at the cards' speed, so the hand-off keeps the same motion. */
function Placeholders({ paused }: { paused: boolean }) {
  return (
    <div className={styles.viewport} data-paused={paused || undefined}>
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
          // With a modifier the keys are the browser's (Alt+← is Back, Ctrl+End jumps down).
          if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          const next = Math.max(0, Math.min(order.length - 1, step(active)));
          setActive(next);
          focusCard(e.currentTarget, next);
        }}
        onFocus={(e) => {
          const list = e.currentTarget;
          const index = indexOf(e.target);
          if (index === null) return;
          setActive(index);
          // Tab from outside lands on the card left last, which the row may have carried off
          // screen since: take the card nearest the clear area's left edge instead (focusCard
          // moves it clear). Not the first card wholly in view: the row never stops, so the edge
          // card is nearly always a pixel or so into the fade and would be skipped.
          const fromOutside = !list.contains(e.relatedTarget as Node | null);
          if (fromOutside && !inClearView(list, index)) focusCard(list, nearestToLeftEdge(list));
        }}
      >
        {order.map((pkg, i) => (
          <Card key={pkg.name} pkg={pkg} index={i} tabStop={i === active} />
        ))}
      </ul>
    </div>
  );
}

function Card({ pkg, index, tabStop }: { pkg: Package; index: number; tabStop: boolean }) {
  return (
    <li className={styles.card} data-index={index}>
      <a href={packageUrl(pkg.name)} className={styles.name} tabIndex={tabStop ? 0 : -1}>
        {pkg.name}
      </a>
      {pkg.description && <span className={styles.description}>{pkg.description}</span>}
    </li>
  );
}

// The row moves by a CSS transform, which scrolling can't undo: a card carried past the left edge
// is out of the viewport's scroll range, so the browser can't bring it into view on focus. While
// a card has focus the row is paused (:focus-within), and these helpers move it by the animation's
// own time instead, which is what the row's position is. With reduced motion there is no
// animation, and focus scrolls the viewport as usual (clear of the fades by scroll-padding).

function indexOf(target: EventTarget): number | null {
  const card = (target as Element).closest?.("li[data-index]");
  return card ? Number((card as HTMLElement).dataset.index) : null;
}

const cardAt = (list: HTMLElement, i: number) => list.children[i] as HTMLElement;

/** One card's width plus the gap: how far the row moves per card. */
function pitchOf(list: HTMLElement): number {
  if (list.children.length < 2) return 1;
  return (
    cardAt(list, 1).getBoundingClientRect().left - cardAt(list, 0).getBoundingClientRect().left
  );
}

/** The viewport's clear area (inside its faded edges) and the card's box, both on screen. */
function bounds(list: HTMLElement, i: number) {
  const viewport = list.parentElement!;
  const v = viewport.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(viewport).scrollPaddingLeft) || 0;
  const c = cardAt(list, i).getBoundingClientRect();
  return { left: v.left + pad, right: v.right - pad, card: c };
}

function inClearView(list: HTMLElement, i: number): boolean {
  const { left, right, card } = bounds(list, i);
  return card.left >= left - 0.5 && card.right <= right + 0.5;
}

/** The card nearest the clear area's left edge: one more than half past it counts as gone. */
function nearestToLeftEdge(list: HTMLElement): number {
  const { left, card } = bounds(list, 0);
  const i = Math.max(0, Math.round((left - card.left) / pitchOf(list)));
  return Math.min(i, list.children.length - 1);
}

function focusCard(list: HTMLElement, i: number) {
  const link = cardAt(list, i).querySelector("a")!;
  const [animation] = list.getAnimations();
  if (!animation) {
    link.focus();
    return;
  }
  link.focus({ preventScroll: true });
  // Shift the row by the animation's time so the card sits inside the clear area.
  const { left, right, card } = bounds(list, i);
  const shift = card.left < left ? card.left - left : card.right > right ? card.right - right : 0;
  if (shift === 0) return;
  const duration = animation.effect!.getComputedTiming().duration as number;
  // The animation moves the row by every card's pitch over its duration.
  const distance = list.children.length * pitchOf(list);
  const time = Number(animation.currentTime ?? 0) + (shift / distance) * duration;
  animation.currentTime = Math.max(0, time);
}
