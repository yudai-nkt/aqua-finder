---
id: 01MAP1N4W4ZSNGHTS4NKVSPC1T
anchor: '@file'
created: 2026-12-25T07:29:12Z
norm: '1'
sig: 8e7430f31889b761
body_hash: 3bcc268ea90c3b22
raw_hash: 75df94ed65e17850
lines: 1-84
---

setup-node's Node only runs pnpm itself; pnpm scripts run on the exact runtime pinned in pnpm-lock.yaml via devEngines.runtime, so do not reintroduce a hard-coded node-version.
