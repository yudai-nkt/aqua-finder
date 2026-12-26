import { DEFAULT_GENERATE_FLAGS, type GenerateFlags } from "./commands.ts";
import { storedPreference } from "./storedPreference.ts";

export const GENERATE_FLAGS_KEY = "aqua-finder:generate-flags";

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

const usePreference = storedPreference(
  GENERATE_FLAGS_KEY,
  parseGenerateFlags,
  DEFAULT_GENERATE_FLAGS,
);

/** The `aqua generate` flag toggles, persisted in localStorage and shared by every copy button. */
export function useGenerateFlags(): [GenerateFlags, (next: GenerateFlags) => void] {
  const [flags, setRaw] = usePreference();
  return [flags, (next) => setRaw(JSON.stringify(next))];
}
