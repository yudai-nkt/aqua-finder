---
id: 01MAP1N4SG2ASH6VWE61ME9NSS
anchor: '@file'
created: 2026-12-25T07:29:12Z
norm: '1'
sig: 021fb596db81e6d0
body_hash: 03715315d64fdb7a
raw_hash: b5bd2ff390565576
lines: 1-64
---

engines.node and devEngines.runtime must name the same Node.js major: Vercel picks the build's major only from engines.node, while pnpm scripts (exact version pinned in pnpm-lock.yaml) and actions/setup-node (node-version-file: package.json) read devEngines.runtime. Renovate's Node.js group bumps both, plus @types/node, in one PR.
