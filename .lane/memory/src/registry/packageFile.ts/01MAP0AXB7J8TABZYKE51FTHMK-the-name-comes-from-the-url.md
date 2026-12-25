---
id: 01MAP0AXB7J8TABZYKE51FTHMK
anchor: function packageFileUrlInPkgs
created: 2026-12-25T07:06:08Z
norm: '1'
---

The name comes from the URL and decodePackageName turns %2F into /, so '.', '..' and empty segments must be refused before any fetch (checked after '#' maps to '/'), plus the pathname prefix check: otherwise the fast path renders another repository's file on our page.
