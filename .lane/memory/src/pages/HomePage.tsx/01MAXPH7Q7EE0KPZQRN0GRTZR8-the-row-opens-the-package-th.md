---
id: 01MAXPH7Q7EE0KPZQRN0GRTZR8
anchor: function ResultRow
created: 2026-12-28T06:48:45Z
norm: '1'
---

The row opens the package through the name link stretched over it (.name::after, position:absolute inset:0 on a position:relative row), not by wrapping the row in <a>: the link's accessible name must stay the package name alone. The stretched link takes clicks on the description, so Playwright's locator.click() on it waits forever ('intercepts pointer events'); e2e/search.spec.ts clicks its spot with page.mouse instead.
