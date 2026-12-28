---
id: 01MAXPH7NKSYMAYDJKSX5GVD6E
anchor: function SearchResults
created: 2026-12-28T06:48:45Z
norm: '1'
sig: 3a9a18ef305f0451
body_hash: dc37e88b5cb99804
raw_hash: e1612222a77e18cd
lines: 130-178
supersedes: 01MAP3SS9A54NQ74VW29SSR51K
---

highlightNameRanges/highlightRanges (name, description and the joined latestCommands) are called here, per result, alongside searchPackages, so they only ever see the deferred query. Moving them into HomePage or passing the live query down would put fuzzy matching on every keystroke's urgent render.
