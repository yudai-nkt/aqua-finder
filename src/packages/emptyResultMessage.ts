const numberFormat = new Intl.NumberFormat("en-US");

/** Absence is asserted only after the whole registry has loaded. */
export function emptyResultMessage(done: boolean, loaded: number): string {
  return done
    ? "Not in aqua-registry."
    : `Not found yet. Still loading (${numberFormat.format(loaded)} packages so far)…`;
}
