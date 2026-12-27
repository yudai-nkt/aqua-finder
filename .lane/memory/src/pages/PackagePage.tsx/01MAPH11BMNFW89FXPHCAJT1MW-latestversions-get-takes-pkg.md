---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
sig: b0653f1bf59e5d00
body_hash: d89553d087949301
raw_hash: 5e158bec94ebbe76
vouched: 2026-12-27T04:34:12Z
lines: 109-142
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
