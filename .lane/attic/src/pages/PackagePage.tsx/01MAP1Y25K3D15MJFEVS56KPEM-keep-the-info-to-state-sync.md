---
id: 01MAP1Y25K3D15MJFEVS56KPEM
anchor: function PackagePage
created: 2026-12-25T07:34:04Z
norm: '1'
---

Keep the info-to-state sync effect in PackagePage, not in PackageDetail: PackagePage commits at once with its inner Suspense fallback, so the mark is saved to this history entry even while the package is still loading. The router's info prop is the last intercepted navigation's info. It survives setStateSync (updateCurrentEntry fires no navigate event) and suspension, and any later navigation (Back, reload, link) clears it. Render from state OR info, never info alone.
