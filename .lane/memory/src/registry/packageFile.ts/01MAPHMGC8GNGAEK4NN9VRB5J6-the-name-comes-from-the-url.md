---
id: 01MAPHMGC8GNGAEK4NN9VRB5J6
anchor: function urlInPkgs
created: 2026-12-25T12:08:28Z
norm: '1'
---

The name comes from the URL and decodePackageName turns %2F into /, so '.', '..' and empty segments must be refused before any fetch (checked after '#' maps to '/'), plus the pathname prefix check: otherwise the fast path renders another repository's file on our page. Shared by the registry.yaml fast path and pkg.yaml (latest version).
