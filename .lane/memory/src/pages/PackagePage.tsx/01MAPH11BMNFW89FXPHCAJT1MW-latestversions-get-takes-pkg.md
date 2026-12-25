---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
sig: a0c32215529766ef
body_hash: 8b6ec1956a10dada
raw_hash: 416c00427675322d
vouched: 2026-12-25T23:53:27Z
lines: 109-142
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
