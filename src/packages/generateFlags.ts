import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_GENERATE_FLAGS, type GenerateFlags } from "./commands.ts";

export const GENERATE_FLAGS_KEY = "aqua-explorer:generate-flags";

export function parseGenerateFlags(raw: string | null): GenerateFlags {
  if (raw === null) return DEFAULT_GENERATE_FLAGS;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_GENERATE_FLAGS;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    return DEFAULT_GENERATE_FLAGS;
  const { global, detail } = parsed as Record<string, unknown>;
  return { global: global === true, detail: detail === true };
}

// A user preference (not streamed data), so a synchronous external store is appropriate.
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedFlags = DEFAULT_GENERATE_FLAGS;
// Used when localStorage is unavailable (private mode, quota): toggles still work until reload.
let memoryRaw: string | null = null;

function readStorage(): string | null {
  try {
    return localStorage.getItem(GENERATE_FLAGS_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function getSnapshot(): GenerateFlags {
  const raw = readStorage();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedFlags = parseGenerateFlags(raw);
  }
  return cachedFlags;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === GENERATE_FLAGS_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The `aqua generate` flag toggles, persisted in localStorage and shared by every copy button. */
export function useGenerateFlags(): [GenerateFlags, (next: GenerateFlags) => void] {
  const flags = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_GENERATE_FLAGS);
  const setFlags = useCallback((next: GenerateFlags) => {
    memoryRaw = JSON.stringify(next);
    try {
      localStorage.setItem(GENERATE_FLAGS_KEY, memoryRaw);
    } catch {
      // Falls back to memoryRaw.
    }
    listeners.forEach((l) => l());
  }, []);
  return [flags, setFlags];
}
