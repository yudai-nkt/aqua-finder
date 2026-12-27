---
id: 01MATT029MSB1AV5WA10T30B44
anchor: const STORAGE_KEY_PREFIX
created: 2026-12-27T03:51:33Z
norm: '1'
---

The privacy page names this prefix instead of listing keys, so new preferences need no policy edit. storedPreference only accepts StorageKey, so a key outside the prefix fails typecheck. A new kind of stored data (not a setting, e.g. history or search terms) still needs the policy wording revisited.
