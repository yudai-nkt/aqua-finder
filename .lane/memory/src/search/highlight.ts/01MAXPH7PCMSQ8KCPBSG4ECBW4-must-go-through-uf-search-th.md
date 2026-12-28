---
id: 01MAXPH7PCMSQ8KCPBSG4ECBW4
anchor: function highlightRanges
created: 2026-12-28T06:48:45Z
norm: '1'
sig: 8f692ac1b365b9d0
body_hash: b1adc430fe87bbc1
raw_hash: e518fa4e0cac1bc1
lines: 11-18
supersedes: 01MAP3SP64YA0CKT5V1DP7V8NK
---

Must go through uf.search (the whole query, the shared instance from fuzzy.ts), never uf.filter + uf.info: only search() applies '-term' exclusions, and filter/info would mark an excluded term or drop the positive one. Whole query, not term by term, so a row found only through what it does not show (aliases, search words, an older version's command) gets no marks.
