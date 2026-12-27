import { useSyncExternalStore } from "react";

/**
 * A user preference (not streamed data) kept in localStorage under `key`, so a synchronous
 * external store is appropriate. Returns a hook giving the parsed value and a setter that takes
 * the raw string to store. When localStorage is unavailable (private mode, quota) the value lives
 * in memory: changes still work until reload. Other tabs' changes arrive via the `storage` event.
 */
export function storedPreference<T>(
  key: string,
  parse: (raw: string | null) => T,
  fallback: T,
): () => [T, (raw: string) => void] {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue = fallback;
  let memoryRaw: string | null = null;

  function readStorage(): string | null {
    try {
      return localStorage.getItem(key) ?? memoryRaw;
    } catch {
      return memoryRaw;
    }
  }

  function getSnapshot(): T {
    const raw = readStorage();
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedValue = parse(raw);
    }
    return cachedValue;
  }

  function subscribe(onChange: () => void): () => void {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) onChange();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  }

  function setRaw(raw: string) {
    memoryRaw = raw;
    try {
      localStorage.setItem(key, raw);
    } catch {
      // Falls back to memoryRaw.
    }
    listeners.forEach((l) => l());
  }

  return function usePreference() {
    const value = useSyncExternalStore(subscribe, getSnapshot, () => fallback);
    return [value, setRaw];
  };
}
