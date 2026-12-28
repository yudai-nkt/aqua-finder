---
id: 01MAXPH7Q7EE0KPZQRN0GRTZR8
anchor: function ResultRow
created: 2026-12-28T06:48:45Z
norm: '1'
sig: 013e39332d85bf80
body_hash: b6f4c7d01388c0fa
raw_hash: 1a91f09ec693b027
lines: 26-62
---

The row opens the package through the name link stretched over it (.name::after, position:absolute inset:0 on a position:relative row), not by wrapping the row in <a>: the link's accessible name must stay the package name alone. The stretched link takes clicks on the description, so Playwright's locator.click() on it waits forever ('intercepts pointer events'); e2e/search.spec.ts clicks its spot with page.mouse instead.
