/**
 * Yields to the event loop with a plain macrotask (MessageChannel), so pending input and React's
 * own render tasks get a turn before the next chunk is processed.
 *
 * `scheduler.yield()` is deliberately not used: its continuation is prioritised over other tasks,
 * which starves React's transition renders until the whole registry has been parsed.
 */
export function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}
