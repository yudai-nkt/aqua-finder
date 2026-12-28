---
id: 01MANXCNKVMG41CFQHGH39Z43Q
anchor: function Layout
created: 2026-12-25T06:14:40Z
norm: '1'
sig: 45e00b14d11555d5
body_hash: fa0e9eaf15387f0c
raw_hash: 5fd72a3f46a13a0c
vouched: 2026-12-28T05:46:59Z
lines: 16-70
---

The Suspense around the page area must stay OUTSIDE the pathname-keyed PageErrorBoundary: inside it, it would remount per navigation and flash its fallback (blank <main>) for the deferred privacy page. Pages that want a visible loading state keep their own inner Suspense.
