---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
sig: a0c32215529766ef
body_hash: 6098d04d3949a5c6
raw_hash: 9a49f007019fb978
lines: 109-142
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
