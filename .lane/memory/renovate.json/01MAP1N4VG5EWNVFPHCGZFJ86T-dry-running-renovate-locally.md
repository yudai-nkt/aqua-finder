---
id: 01MAP1N4VG5EWNVFPHCGZFJ86T
anchor: '@file'
created: 2026-12-25T07:29:12Z
norm: '1'
sig: 021fb596db81e6d0
body_hash: 38b2f133f5c167c2
raw_hash: 42870a7884c11d92
lines: 1-82
---

Dry-running Renovate locally: --platform=local only sees git-tracked files (commit renovate.json first); Renovate 45.x needs Node >=26.13.1, so run its dist/renovate.js with node_modules/.bin/node; npx refuses here (devEngines.packageManager is pnpm), use pnpm dlx.
