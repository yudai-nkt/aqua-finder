---
id: 01MATWMMA44G7B8G4Z245YMBC5
anchor: '@file'
created: 2026-12-27T04:37:44Z
norm: '1'
sig: edf1f0b3b89a67af
body_hash: 9a3ca1f72e6da81d
raw_hash: ca633b08dd842cf8
lines: 1-41
supersedes: 01MATW8MHN6JJA7EJ66J4W5F7R
---

A lane clones main's node_modules, including node_modules/.vite. Importing a new @funstack/ui subpath (e.g. /switch, /popover) can make the first browser run re-optimize mid-run, and every test that renders it fails with "Cannot read properties of null (reading 'use' / 'useState')" (two Reacts). Seen even after deleting node_modules/.vite/vitest when running a single test file; a cold full `pnpm test` (what CI runs: it caches only the pnpm store) passed. Rerun before trusting that error. Seen 2026-12-27.
