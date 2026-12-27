---
id: 01MATT028SQEETN1V4F36R9ADV
anchor: '@file'
created: 2026-12-27T03:51:33Z
norm: '1'
supersedes: 01MANWX9SAFHDFC228CXS8VE0E
---

Server component (no "use client"): rendered at build time, code not shipped. Keep it free of hooks/handlers. Everything it imports joins the RSC module graph, so it takes STORAGE_KEY_PREFIX from storageKey.ts (no React imports), not from storedPreference.ts or the preference modules.
