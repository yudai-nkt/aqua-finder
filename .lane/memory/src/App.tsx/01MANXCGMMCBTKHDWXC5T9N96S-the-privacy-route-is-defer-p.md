---
id: 01MANXCGMMCBTKHDWXC5T9N96S
anchor: const routes
created: 2026-12-25T06:14:35Z
norm: '1'
sig: 5eb10a6cc35532a7
body_hash: a43aa7999955539a
raw_hash: c66ce2a1d44142b7
vouched: 2026-12-26T04:26:55Z
lines: 18-39
---

The /privacy route is defer(<PrivacyPage />) with no Suspense of its own: it suspends into the persistent Suspense in Layout. A Suspense inside a route element mounts fresh on each navigation and shows its fallback immediately (transitions only hold old UI for already-visible boundaries), which blanked <main>.
