"use client";

import { aquaGenerateCommand } from "../packages/commands.ts";
import { useGenerateFlags } from "../packages/generateFlags.ts";
import { CopyButton } from "./CopyButton.tsx";
import styles from "./GenerateCommand.module.css";

/** Flag toggles (persisted) and the `aqua generate` command with a copy button. */
export function GenerateCommand({ name }: { name: string }) {
  const [flags, setFlags] = useGenerateFlags();
  const command = aquaGenerateCommand(name, flags);
  return (
    <div className={styles.root}>
      <div className={styles.toggles}>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={flags.detail}
            onChange={(e) => setFlags({ ...flags, detail: e.target.checked })}
          />
          Include description and link <code className={styles.flag}>--detail</code>
        </label>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={flags.global}
            onChange={(e) => setFlags({ ...flags, global: e.target.checked })}
          />
          Global configuration <code className={styles.flag}>-g</code>
        </label>
      </div>
      <div className={styles.block}>
        <code className={styles.command}>
          <span className={styles.prompt}>$ </span>
          {command}
        </code>
        <CopyButton text={command} ariaLabel={`Copy aqua generate command for ${name}`} tone="dark">
          Copy
        </CopyButton>
      </div>
    </div>
  );
}
