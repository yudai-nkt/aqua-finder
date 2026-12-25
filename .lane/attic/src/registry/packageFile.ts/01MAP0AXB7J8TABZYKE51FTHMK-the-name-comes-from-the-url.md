---
id: 01MAP0AXB7J8TABZYKE51FTHMK
anchor: function packageFileUrlInPkgs
created: 2026-12-25T07:06:08Z
norm: '1'
sig: ff120245033a0777
body_hash: 487c9167435f8fa5
raw_hash: 149e833a8add1567
lines: 32-37
---

The name comes from the URL and decodePackageName turns %2F into /, so '.', '..' and empty segments must be refused before any fetch (checked after '#' maps to '/'), plus the pathname prefix check: otherwise the fast path renders another repository's file on our page.
