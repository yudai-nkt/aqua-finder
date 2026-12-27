---
id: 01MANXCNKVMG41CFQHGH39Z43Q
anchor: function Layout
created: 2026-12-25T06:14:40Z
norm: '1'
sig: 45e00b14d11555d5
body_hash: 30fde9f77c852fdc
raw_hash: b97da0428cd43b45
vouched: 2026-12-27T12:18:50Z
lines: 16-70
---

The Suspense around the page area must stay OUTSIDE the pathname-keyed PageErrorBoundary: inside it, it would remount per navigation and flash its fallback (blank <main>) for the deferred privacy page. Pages that want a visible loading state keep their own inner Suspense.
