---
id: 01MAP2HXS3EJCY0XY60AAHTEWX
anchor: function PackagePage
created: 2026-12-25T07:44:55Z
norm: '1'
sig: bded70bdbcee921a
body_hash: 4b90c1efa1020474
raw_hash: 1153be5ec2c67062
lines: 33-68
supersedes: 01MAP1Y25K3D15MJFEVS56KPEM
---

Keep the info-to-state sync effect in PackagePage, not in PackageDetail: PackagePage commits at once with its inner Suspense fallback, so the mark is saved even while the package loads. The effect needs all three of its guards. (1) The info says Random. (2) The state isn't marked yet; without this check the write re-renders and loops forever (pinned by a test). (3) navigation.currentEntry?.id equals useLocation().entryId; setStateSync writes to the current entry, so a navigation that starts before the effect would otherwise get the mark and lose its own state, such as Home's query (pinned by race E2E tests). The router's docs say info lasts 'only during the navigation', but its code keeps info until the next navigate event (through setStateSync and suspension). This design relies on that behaviour, and e2e/random.spec.ts guards it.
