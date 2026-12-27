---
id: 01MANWX9SAFHDFC228CXS8VE0E
anchor: '@file'
created: 2026-12-25T06:06:16Z
norm: '1'
sig: 12956afab6ebb576
body_hash: 44da93f38d902a8c
raw_hash: 473bc50128576090
lines: 1-95
---

Server component (no "use client"): rendered at build time, code not shipped. Keep it free of hooks/handlers. Everything it imports joins the RSC module graph: GENERATE_FLAGS_KEY comes from generateFlags.ts, which also imports useSyncExternalStore; that is harmless only because the hook is not called at module scope.
