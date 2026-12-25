---
id: 01MAPHMGC8GNGAEK4NN9VRB5J6
anchor: function urlInPkgs
created: 2026-12-25T12:08:28Z
norm: '1'
sig: 471041b6a2ef9244
body_hash: 5bb4a533b03f5e97
raw_hash: b9f82561f16b9242
lines: 35-39
---

The name comes from the URL and decodePackageName turns %2F into /, so '.', '..' and empty segments must be refused before any fetch (checked after '#' maps to '/'), plus the pathname prefix check: otherwise the fast path renders another repository's file on our page. Shared by the registry.yaml fast path and pkg.yaml (latest version).
