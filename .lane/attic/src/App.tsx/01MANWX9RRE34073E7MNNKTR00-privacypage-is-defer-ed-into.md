---
id: 01MANWX9RRE34073E7MNNKTR00
anchor: ROUTE_PATHS.privacy
created: 2026-12-25T06:06:16Z
norm: '1'
---

PrivacyPage is defer()ed into its own RSC payload (name "PrivacyPage") so the main payload every page downloads stays small. defer() requires the Suspense boundary around it. Client navigation is a router transition, so no fallback flash; fallback=null only shows on direct load before the payload arrives.
