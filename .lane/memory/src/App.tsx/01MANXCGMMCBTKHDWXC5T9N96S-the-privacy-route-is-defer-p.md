---
id: 01MANXCGMMCBTKHDWXC5T9N96S
anchor: const routes
created: 2026-12-25T06:14:35Z
norm: '1'
sig: 5eb10a6cc35532a7
body_hash: 514c29ce036f9e5c
raw_hash: e812eaca25accdf6
lines: 18-39
---

The /privacy route is defer(<PrivacyPage />) with no Suspense of its own: it suspends into the persistent Suspense in Layout. A Suspense inside a route element mounts fresh on each navigation and shows its fallback immediately (transitions only hold old UI for already-visible boundaries), which blanked <main>.
