---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
sig: b0653f1bf59e5d00
body_hash: e604703772ddb4f9
raw_hash: c135c2317deb131b
vouched: 2026-12-26T04:26:55Z
lines: 109-142
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
