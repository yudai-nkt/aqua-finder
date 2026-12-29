import {
  IconArchive,
  IconBrandGithub,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCopy,
  IconDice5,
  IconDownload,
  IconFileCode,
  IconHammer,
  IconPackage,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconScale,
  IconSearch,
  IconShieldCheck,
  IconShieldOff,
  IconShieldLock,
  IconTag,
  IconTerminal,
  IconVersions,
  IconX,
  type Icon as TablerIcon,
} from "@tabler/icons-react";

// Tabler Icons (MIT), https://tabler.io/icons
const ICONS = {
  dice: IconDice5,
  copy: IconCopy,
  check: IconCheck,
  cross: IconX,
  github: IconBrandGithub,
  tag: IconTag,
  fileCode: IconFileCode,
  archive: IconArchive,
  download: IconDownload,
  terminal: IconTerminal,
  hammer: IconHammer,
  box: IconPackage,
  shieldLock: IconShieldLock,
  license: IconScale,
  shieldCheck: IconShieldCheck,
  shieldOff: IconShieldOff,
  versions: IconVersions,
  pause: IconPlayerPause,
  play: IconPlayerPlay,
  search: IconSearch,
  chevronDown: IconChevronDown,
  chevronRight: IconChevronRight,
  refresh: IconRefresh,
} satisfies Record<string, TablerIcon>;

export type IconName = keyof typeof ICONS;

/** A Tabler icon. Decorative (aria-hidden) unless `label` is given. */
export function Icon({
  name,
  size = 18,
  label,
}: {
  name: IconName;
  size?: number;
  label?: string;
}) {
  const Component = ICONS[name];
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return <Component size={size} stroke={2} style={{ flexShrink: 0 }} {...a11y} />;
}
