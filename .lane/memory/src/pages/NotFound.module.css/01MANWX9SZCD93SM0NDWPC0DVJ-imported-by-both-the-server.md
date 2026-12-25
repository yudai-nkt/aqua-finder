---
id: 01MANWX9SZCD93SM0NDWPC0DVJ
anchor: '@file'
created: 2026-12-25T06:06:16Z
norm: '1'
sig: e3b0c44298fc1c14
body_hash: ad610f765239ed6b
raw_hash: 02b7d3007c269add
lines: 1-10
---

Imported by both the server NotFoundPage and the client PackagePage, so its rules ship in both the server and client CSS chunks. Keep it to the shared .notFound box; do not merge it back into PackagePage.module.css (that duplicated the whole file into the server CSS that is preloaded on every page).
