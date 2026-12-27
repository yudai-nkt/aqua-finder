---
id: 01MANXCNKVMG41CFQHGH39Z43Q
anchor: function Layout
created: 2026-12-25T06:14:40Z
norm: '1'
sig: 45e00b14d11555d5
body_hash: 778653a6fb84173c
raw_hash: 0f76228df246f96b
vouched: 2026-12-27T20:42:42Z
lines: 16-70
---

The Suspense around the page area must stay OUTSIDE the pathname-keyed PageErrorBoundary: inside it, it would remount per navigation and flash its fallback (blank <main>) for the deferred privacy page. Pages that want a visible loading state keep their own inner Suspense.
