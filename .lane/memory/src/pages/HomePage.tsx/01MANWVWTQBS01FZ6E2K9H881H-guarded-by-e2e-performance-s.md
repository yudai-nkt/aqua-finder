---
id: 01MANWVWTQBS01FZ6E2K9H881H
anchor: function SearchResults
created: 2026-12-25T06:05:30Z
norm: '1'
sig: 3a9a18ef305f0451
body_hash: 31c71088d22c5410
raw_hash: cea33e37c7051d67
lines: 81-116
---

Guarded by e2e/performance.spec.ts: SearchResults must receive only the deferred query and be the only caller of searchPackages on Home; any extra caller or a non-deferred query fails the per-keystroke mark count / urgent-render probe.
