---
id: 01MAP3SS9A54NQ74VW29SSR51K
anchor: function SearchResults
created: 2026-12-25T08:06:41Z
norm: '1'
sig: 3a9a18ef305f0451
body_hash: 2b9d5e0405eac27a
raw_hash: 26e320b90eb11092
lines: 98-142
supersedes: 01MAP3B1ZA06CHWV854Z47R5NW
---

highlightNameRanges/highlightRanges are called here, per result, alongside searchPackages, so they only ever see the deferred query. Moving them into HomePage or passing the live query down would put fuzzy matching on every keystroke's urgent render.
