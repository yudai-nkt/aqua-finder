"use client";

import styles from "./NotFound.module.css";

export function NotFoundPage() {
  return (
    <div className={styles.notFound} role="status">
      <strong>Page not found.</strong>
      <a href="/">Search aqua-registry</a>
    </div>
  );
}
