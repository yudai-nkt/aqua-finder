---
id: 01MATW8MHN6JJA7EJ66J4W5F7R
anchor: '@file'
created: 2026-12-27T04:31:11Z
norm: '1'
---

A lane clones main's node_modules, including node_modules/.vite/vitest. Importing a new @funstack/ui subpath (e.g. /switch) then makes the first browser run re-optimize mid-run and every test that renders it fail with "Cannot read properties of null (reading 'use')" (two Reacts). Rerun, or delete node_modules/.vite/vitest; a cold cache (as in CI) passes. Seen 2026-12-27.
