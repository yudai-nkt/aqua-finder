---
id: 01MAP3B1ZA06CHWV854Z47R5NW
anchor: function SearchResults
created: 2026-12-25T07:58:39Z
norm: '1'
---

highlightRanges is called here, per result, alongside searchPackages, so it only ever sees the deferred query. Moving it into HomePage or passing the live query down would put fuzzy matching on every keystroke's urgent render.
