import type { ReactNode } from "react";
import type { Range } from "../search/highlight.ts";
import styles from "./Highlight.module.css";

/**
 * `text` with each range wrapped in <mark>. The text content stays the whole string, so a link
 * around it keeps its full accessible name.
 */
export function Highlight({ text, ranges }: { text: string; ranges: readonly Range[] }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) parts.push(text.slice(at, start));
    parts.push(
      <mark key={start} className={styles.mark}>
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}
