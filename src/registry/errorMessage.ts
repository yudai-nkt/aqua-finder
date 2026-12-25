export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`Registry request failed: HTTP ${status}`);
    this.name = "HttpError";
  }
}

const numberFormat = new Intl.NumberFormat("en-US");

/** A user-facing explanation of why the registry failed to load. */
export function registryErrorDetail(error: unknown, loaded: number): string {
  if (error instanceof HttpError) return `raw.githubusercontent.com answered HTTP ${error.status}.`;
  if (loaded === 0) return "Couldn't reach raw.githubusercontent.com. Check your connection.";
  return `The connection to raw.githubusercontent.com was interrupted after ${numberFormat.format(loaded)} packages.`;
}
