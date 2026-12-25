---
id: 01MAP3B1YJ7QQGPJDK7H5MY90T
anchor: function highlightRanges
created: 2026-12-25T07:58:39Z
norm: '1'
---

Matches the WHOLE query at once with the shared uFuzzy instance (src/search/fuzzy.ts), not term by term: a row found only through commands/aliases/search words, or with terms spread over name and commands, must get no marks. uFuzzy's own ranges for a last-segment exact match can point at the owner (cli/cli -> [0,3]), so the exact-tier check runs first and returns the last segment.
