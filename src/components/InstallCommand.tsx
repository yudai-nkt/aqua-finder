"use client";

import { Tabs } from "@funstack/ui/tabs";
import {
  aquaGenerateCommand,
  canInstall,
  INSTALL_TOOLS,
  miseUseCommand,
  pnpmAddCommand,
  type GenerateFlags,
  type InstallTool,
} from "../packages/commands.ts";
import { useGenerateFlags } from "../packages/generateFlags.ts";
import { useInstallTool } from "../packages/installTool.ts";
import type { Package } from "../registry/types.ts";
import { CopyButton } from "./CopyButton.tsx";
import styles from "./InstallCommand.module.css";

const TOOLS: Record<
  InstallTool,
  {
    command: (name: string, flags: GenerateFlags) => string;
    copyLabel: string;
    unsupported: string;
  }
> = {
  aqua: { command: aquaGenerateCommand, copyLabel: "aqua generate", unsupported: "" },
  mise: {
    command: miseUseCommand,
    copyLabel: "mise use",
    unsupported: "mise's aqua backend can't install this package.",
  },
  pnpm: {
    command: pnpmAddCommand,
    copyLabel: "pnpm add",
    unsupported: "pnpm's aqua: protocol installs only GitHub release packages.",
  },
};

/**
 * Tabs for aqua, mise and pnpm (the choice persisted), each with its install command, the shared
 * flag toggles and a copy button, or a one-line reason when that tool can't install the package.
 */
export function InstallCommand({ pkg }: { pkg: Pick<Package, "name" | "type" | "repo"> }) {
  const [tool, setTool] = useInstallTool();
  return (
    <Tabs.Root<InstallTool> value={tool} valueChangeAction={setTool} className={styles.root}>
      <Tabs.List aria-label="Install with" className={styles.tabs}>
        {INSTALL_TOOLS.map((t) => (
          <Tabs.Tab<InstallTool> key={t} value={t} className={styles.tab}>
            {t}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {INSTALL_TOOLS.map((t) =>
        canInstall(t, pkg) ? (
          // The panel starts with a checkbox, so it needs no tab stop of its own (APG).
          <Tabs.Panel<InstallTool> key={t} value={t} tabIndex={-1} className={styles.panel}>
            <ToolCommand tool={t} name={pkg.name} />
          </Tabs.Panel>
        ) : (
          <Tabs.Panel<InstallTool> key={t} value={t} className={styles.panel}>
            <p className={styles.unsupported}>{TOOLS[t].unsupported}</p>
          </Tabs.Panel>
        ),
      )}
    </Tabs.Root>
  );
}

function ToolCommand({ tool, name }: { tool: InstallTool; name: string }) {
  const [flags, setFlags] = useGenerateFlags();
  const { command: build, copyLabel } = TOOLS[tool];
  const command = build(name, flags);
  return (
    <>
      <div className={styles.toggles}>
        {tool === "aqua" && (
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={flags.detail}
              onChange={(e) => setFlags({ ...flags, detail: e.target.checked })}
            />
            Include description and link <code className={styles.flag}>--detail</code>
          </label>
        )}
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
        <code className={styles.command}>{command}</code>
        <CopyButton text={command} ariaLabel={`Copy ${copyLabel} command for ${name}`} tone="dark">
          Copy
        </CopyButton>
      </div>
    </>
  );
}
