"use client";

import { Switch } from "@funstack/ui/switch";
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

type CommandPackage = Pick<Package, "name" | "latestCommands">;

const TOOLS: Record<
  InstallTool,
  {
    command: (pkg: CommandPackage, flags: GenerateFlags) => string;
    copyLabel: string;
    unsupported: string;
  }
> = {
  aqua: {
    command: (pkg, flags) => aquaGenerateCommand(pkg.name, flags),
    copyLabel: "aqua generate",
    unsupported: "",
  },
  mise: {
    command: (pkg, flags) => miseUseCommand(pkg.name, flags),
    copyLabel: "mise use",
    unsupported: "mise's aqua backend can't install this package.",
  },
  pnpm: {
    command: (pkg, flags) => pnpmAddCommand(pkg.name, flags, pkg.latestCommands),
    copyLabel: "pnpm add",
    unsupported: "pnpm's aqua: protocol installs only GitHub release packages.",
  },
};

/**
 * Tabs for aqua, mise and pnpm (the choice persisted), with one -g switch at the end of their row
 * shared by every tool. Each panel shows its install command and a copy button, or a one-line
 * reason when that tool can't install the package.
 */
export function InstallCommand({
  pkg,
}: {
  pkg: Pick<Package, "name" | "type" | "repo" | "latestCommands">;
}) {
  const [tool, setTool] = useInstallTool();
  const [flags, setFlags] = useGenerateFlags();
  return (
    <Tabs.Root<InstallTool> value={tool} valueChangeAction={setTool} className={styles.root}>
      {/* The switch shares the tabs' row but sits outside the tab list, whose children must all
          be tabs. Tab order: the tabs, the switch, the panel. */}
      <div className={styles.bar}>
        <Tabs.List aria-label="Install with" className={styles.tabs}>
          {INSTALL_TOOLS.map((t) => (
            <Tabs.Tab<InstallTool> key={t} value={t} className={styles.tab}>
              {t}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <label className={styles.toggle}>
          <Switch
            checked={flags.global}
            checkedChangeAction={(global) => setFlags({ global })}
            className={styles.switch}
          />
          Install globally
        </label>
      </div>
      {INSTALL_TOOLS.map((t) => (
        // The panel starts with the command text, not a control, so it keeps its own tab stop.
        <Tabs.Panel<InstallTool> key={t} value={t} className={styles.panel}>
          {canInstall(t, pkg) ? (
            <ToolCommand tool={t} pkg={pkg} flags={flags} />
          ) : (
            <p className={styles.unsupported}>{TOOLS[t].unsupported}</p>
          )}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

function ToolCommand({
  tool,
  pkg,
  flags,
}: {
  tool: InstallTool;
  pkg: CommandPackage;
  flags: GenerateFlags;
}) {
  const { command: build, copyLabel } = TOOLS[tool];
  const command = build(pkg, flags);
  const { name } = pkg;
  return (
    <div className={styles.block}>
      <code className={styles.command}>{command}</code>
      <CopyButton text={command} ariaLabel={`Copy ${copyLabel} command for ${name}`} tone="dark">
        Copy
      </CopyButton>
    </div>
  );
}
