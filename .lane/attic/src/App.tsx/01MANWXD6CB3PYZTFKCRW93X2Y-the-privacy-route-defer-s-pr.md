---
id: 01MANWXD6CB3PYZTFKCRW93X2Y
anchor: const routes
created: 2026-12-25T06:06:20Z
norm: '1'
---

The /privacy route defer()s PrivacyPage into its own RSC payload (name "PrivacyPage") so the main payload every page downloads stays small. defer() requires the Suspense boundary around it. Client navigation is a router transition, so no fallback flash; fallback=null only shows on direct load before the payload arrives.
