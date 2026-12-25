---
id: 01MANXCGNDB4QEQEKP6Z7K34DR
anchor: export function Layout
created: 2026-12-25T06:14:35Z
norm: '1'
---

The Suspense around the page area must stay OUTSIDE the pathname-keyed PageErrorBoundary: inside it, it would remount per navigation and flash its fallback (blank <main>) for the deferred privacy page. Pages that want a visible loading state keep their own inner Suspense.
