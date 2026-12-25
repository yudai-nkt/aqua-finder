---
id: 01MANWVWVKBEWX11FA7C692A5G
anchor: webServer
created: 2026-12-25T06:05:30Z
norm: '1'
---

E2E runs against `vite build` + `vite preview`, never `vite dev` (StrictMode doubles renders and hid the compiler regression). The funstack preview server only serves HTML routes for Accept: text/html, so readiness polls /index.html. reuseExistingServer is false so a stale dist/ is never tested.
