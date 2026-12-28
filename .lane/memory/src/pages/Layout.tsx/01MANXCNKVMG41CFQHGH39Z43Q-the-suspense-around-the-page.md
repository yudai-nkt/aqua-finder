---
id: 01MANXCNKVMG41CFQHGH39Z43Q
anchor: function Layout
created: 2026-12-25T06:14:40Z
norm: '1'
sig: 45e00b14d11555d5
body_hash: 2f347105eadf8fe5
raw_hash: f9a3fdc4cb84d550
vouched: 2026-12-28T05:54:39Z
lines: 16-70
---

The Suspense around the page area must stay OUTSIDE the pathname-keyed PageErrorBoundary: inside it, it would remount per navigation and flash its fallback (blank <main>) for the deferred privacy page. Pages that want a visible loading state keep their own inner Suspense.
