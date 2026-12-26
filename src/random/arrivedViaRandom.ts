import { createContext, use } from "react";

/**
 * Whether the current history entry was opened by Random. Layout decides (it keeps the mark in
 * its own route state) and provides it, so its header button and the page agree.
 */
export const ArrivedViaRandomContext = createContext(false);

export function useArrivedViaRandom(): boolean {
  return use(ArrivedViaRandomContext);
}
