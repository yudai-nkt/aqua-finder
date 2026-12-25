"use client";

import { Button } from "@funstack/ui/button";
import { startTransition, useState, type ReactNode } from "react";
import styles from "./CopyButton.module.css";
import { Icon } from "./Icon.tsx";

/** Copies `text`. Shows "Copied" until the button loses focus or `text` changes (no timer). */
export function CopyButton({
  text,
  ariaLabel,
  children,
  tone = "light",
}: {
  text: string;
  ariaLabel: string;
  children: ReactNode;
  tone?: "light" | "dark";
}) {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = copiedText === text;
  return (
    <Button
      className={tone === "dark" ? `${styles.button} ${styles.dark}` : styles.button}
      aria-label={copied ? `Copied: ${text}` : ariaLabel}
      onBlur={() => setCopiedText(null)}
      action={async () => {
        await navigator.clipboard.writeText(text);
        startTransition(() => setCopiedText(text));
      }}
    >
      {copied ? (
        <>
          <Icon name="check" size={15} />
          Copied
        </>
      ) : (
        <>
          <Icon name="copy" size={15} />
          {children}
        </>
      )}
    </Button>
  );
}
