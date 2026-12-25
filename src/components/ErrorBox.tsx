import type { ReactNode } from "react";
import styles from "../pages/Layout.module.css";

export function ErrorBox({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div role="alert" className={styles.errorBox}>
      <strong className={styles.errorTitle}>{title}</strong>
      <span className={styles.errorDetail}>{detail}</span>
      {children}
    </div>
  );
}
