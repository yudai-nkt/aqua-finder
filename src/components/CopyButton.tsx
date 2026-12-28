"use client";

import { Button } from "@funstack/ui/button";
import { startTransition, useEffect, useState, type ReactNode } from "react";
import styles from "./CopyButton.module.css";
import { Icon } from "./Icon.tsx";

/**
 * Copies `text`. Shows "Copied" (or "Copy failed") for 2 seconds, or until the button loses focus
 * or `text` changes. Without
 * `children` it is a square icon button: a check for Copied, a cross for a failed copy, with
 * `ariaLabel` (and its Copied / Copy failed forms) as its name.
 */
export function CopyButton({
  text,
  ariaLabel,
  children,
  tone = "light",
}: {
  text: string;
  ariaLabel: string;
  children?: ReactNode;
  tone?: "light" | "dark";
}) {
  const iconOnly = children === undefined;
  const iconSize = iconOnly ? 18 : 15;
  // Which text the last copy attempt was for, and how it went; cleared on blur or when `text` changes.
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);
  const copied = result?.text === text && result.ok;
  const failed = result?.text === text && !result.ok;
  // The feedback lasts 2 seconds: a tap on a phone rarely moves focus away, and a check left on
  // the button reads as "done" rather than "copy again". A new copy restarts the count.
  useEffect(() => {
    if (!result) return;
    const id = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(id);
  }, [result]);
  return (
    <Button
      className={[styles.button, tone === "dark" && styles.dark, iconOnly && styles.iconOnly]
        .filter(Boolean)
        .join(" ")}
      aria-label={copied ? `Copied: ${text}` : failed ? `Copy failed: ${text}` : ariaLabel}
      onBlur={() => setResult(null)}
      action={async () => {
        let ok = true;
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Clipboard permission denied or unavailable: say so here instead of failing the page.
          ok = false;
        }
        startTransition(() => setResult({ text, ok }));
      }}
    >
      {/* All three labels share one grid cell, so the button keeps the width of the widest. */}
      <span className={styles.labels}>
        <span
          className={copied || failed ? styles.hidden : styles.label}
          aria-hidden={copied || failed}
        >
          <Icon name="copy" size={iconSize} />
          {children}
        </span>
        <span className={copied ? styles.label : styles.hidden} aria-hidden={!copied}>
          <Icon name="check" size={iconSize} />
          {!iconOnly && "Copied"}
        </span>
        <span className={failed ? styles.label : styles.hidden} aria-hidden={!failed}>
          <Icon name={iconOnly ? "cross" : "copy"} size={iconSize} />
          {!iconOnly && "Copy failed"}
        </span>
      </span>
    </Button>
  );
}
