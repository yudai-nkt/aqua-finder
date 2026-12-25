const ENTRY_START = "  - ";

/**
 * Splits the text of the generated registry.yaml into per-package entry texts.
 * Every entry starts with a line beginning with "  - "; lines before the first entry are skipped.
 */
export async function* splitEntries(text: AsyncIterable<string>): AsyncGenerator<string> {
  let pending = "";
  let entry: string[] | null = null;

  function* takeLine(line: string): Generator<string> {
    if (line.startsWith(ENTRY_START)) {
      if (entry) yield entry.join("\n");
      entry = [line];
    } else if (entry) {
      entry.push(line);
    }
  }

  for await (const chunk of text) {
    pending += chunk;
    let nl: number;
    while ((nl = pending.indexOf("\n")) !== -1) {
      const line = pending.slice(0, nl);
      pending = pending.slice(nl + 1);
      yield* takeLine(line);
    }
  }
  yield* takeLine(pending);
  if (entry) yield (entry as string[]).join("\n");
}
