---
id: 01MATY16Y4XBT35ZY3K57T2AM8
anchor: .methodPopup
created: 2026-12-27T05:02:05Z
norm: '1'
---

Placement lives here, not in FUNSTACK UI (the Popup has side={null}). Never put !important on position-area: the browser applies position-try flips below !important declarations, so a forced position-area never flips (verified 2026-12-27: popup stayed below at 640px with 7px overflow). Below 640px no badge-relative placement fits the popup's width, so without span-all the browser keeps "below" with no room, and focus moving into the dialog scrolls the page (reported on iPhone Vivaldi).
