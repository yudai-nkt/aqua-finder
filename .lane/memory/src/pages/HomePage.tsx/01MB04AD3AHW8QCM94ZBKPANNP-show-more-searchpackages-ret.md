---
id: 01MB04AD3AHW8QCM94ZBKPANNP
anchor: function SearchResults
created: 2026-12-29T05:28:10Z
norm: '1'
sig: f858c47221638823
body_hash: 51360d8823fd88a9
raw_hash: 1597a816924c7f86
lines: 131-196
---

Show more: searchPackages returns every hit (limit defaults to Infinity) and SearchResults slices to RESULT_LIMIT, +RESULT_LIMIT per click. The shown count is stored with the query it was set for and compared during render, so a new query starts again from RESULT_LIMIT without an effect. The button's label carries the total ('N total', or 'N so far' while loading) instead of a count line above the list, which would shift the layout as the query narrows below 50. The e2e fixture has only 30 packages, so HomePage.test.tsx covers this with 120 fake ones.
