/** Turns the `:name+` route param back into a package name; never throws on malformed escapes. */
export function decodePackageName(raw: string): string {
  return raw
    .replace(/\/+$/, "")
    .split("/")
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join("/");
}
