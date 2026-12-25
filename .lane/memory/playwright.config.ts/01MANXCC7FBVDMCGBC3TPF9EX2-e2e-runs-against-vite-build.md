---
id: 01MANXCC7FBVDMCGBC3TPF9EX2
anchor: '@file'
created: 2026-12-25T06:14:30Z
norm: '1'
sig: 8ce9ff7bd0c7470e
body_hash: 36ba2754d81ef7f1
raw_hash: 818af7eea5fa3869
lines: 1-28
---

E2E runs against `vite build` + `vite preview`, never `vite dev` (StrictMode doubles renders and hid the compiler regression). The funstack preview server only serves HTML routes for Accept: text/html, so readiness polls /index.html. reuseExistingServer is false so a stale dist/ is never tested.
