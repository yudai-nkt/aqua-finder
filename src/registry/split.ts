const ENTRY_START = "  - ";

/**
 * Splits the text of the generated registry.yaml into per-package entry texts,
 * grouped by the input chunk in which each entry became complete (empty groups are skipped).
 * Every entry starts with a line beginning with "  - "; lines before the first entry are skipped.
 */
export async function* splitEntryBatches(text: AsyncIterable<string>): AsyncGenerator<string[]> {
  let pending = "";
  let entry: string[] | null = null;
  let batch: string[] = [];

  const takeLine = (line: string) => {
    if (line.startsWith(ENTRY_START)) {
      if (entry) batch.push(entry.join("\n"));
      entry = [line];
    } else if (entry) {
      entry.push(line);
    }
  };

  for await (const chunk of text) {
    pending += chunk;
    let nl: number;
    while ((nl = pending.indexOf("\n")) !== -1) {
      takeLine(pending.slice(0, nl));
      pending = pending.slice(nl + 1);
    }
    if (batch.length > 0) {
      yield batch;
      batch = [];
    }
  }
  takeLine(pending);
  if (entry) batch.push((entry as string[]).join("\n"));
  if (batch.length > 0) yield batch;
}

/** Like `splitEntryBatches`, one entry at a time. */
export async function* splitEntries(text: AsyncIterable<string>): AsyncGenerator<string> {
  for await (const batch of splitEntryBatches(text)) yield* batch;
}
