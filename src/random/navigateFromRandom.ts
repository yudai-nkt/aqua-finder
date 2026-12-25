import { packageUrl } from "../packages/commands.ts";

/** Navigation `info` that marks a navigation as coming from Random. */
type FromRandomInfo = { arrivedVia: "random" };

/**
 * Replace-navigates to a package's detail page, marking the navigation as "arrived via Random"
 * with ephemeral navigation `info`. The detail page reads it from its `info` route prop and keeps
 * the mark in its own route state so Back to this entry still shows it. The mark stays out of the
 * URL, so shared links never show it.
 */
export function navigateFromRandom(name: string): void {
  const info: FromRandomInfo = { arrivedVia: "random" };
  void navigation.navigate(packageUrl(name), { history: "replace", info });
}

/** Whether a route's `info` prop (unknown: any navigation may carry any info) came from Random. */
export function isFromRandom(info: unknown): boolean {
  return (
    typeof info === "object" &&
    info !== null &&
    "arrivedVia" in info &&
    (info as FromRandomInfo).arrivedVia === "random"
  );
}
