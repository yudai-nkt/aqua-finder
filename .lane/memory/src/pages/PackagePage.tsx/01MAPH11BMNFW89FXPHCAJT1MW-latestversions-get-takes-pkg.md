---
id: 01MAPH11BMNFW89FXPHCAJT1MW
anchor: function PackageDetail
created: 2026-12-25T11:57:50Z
norm: '1'
---

latestVersions.get takes pkg.name, not the URL's name: an alias URL has no pkgs/ dir of its own (e2e: an alias URL asks for the canonical package's pkg.yaml).
