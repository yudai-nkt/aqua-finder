---
id: 01MANWVWTQBS01FZ6E2K9H881H
anchor: function SearchResults
created: 2026-12-25T06:05:30Z
norm: '1'
sig: 3a9a18ef305f0451
body_hash: dc37e88b5cb99804
raw_hash: e1612222a77e18cd
vouched: 2026-12-28T06:48:45Z
lines: 81-116
---

Guarded by e2e/performance.spec.ts: SearchResults must receive only the deferred query and be the only caller of searchPackages on Home; any extra caller or a non-deferred query fails the per-keystroke mark count / urgent-render probe.
