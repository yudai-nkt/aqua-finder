---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
sig: b0653f1bf59e5d00
body_hash: 041e56c6cedf3687
raw_hash: a598134ff912f423
vouched: 2026-12-26T20:50:53Z
lines: 109-142
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
