---
id: 01MATY1FE7K298304AG8QW2XBE
anchor: '@file'
created: 2026-12-27T05:02:14Z
norm: '1'
sig: b16dde82e3cde20f
body_hash: 49221902a2ffb5a6
raw_hash: ca4aec18fa355c03
lines: 1-416
---

.methodPopup placement lives here, not in FUNSTACK UI (the Popup has side={null}). Never put !important on position-area: the browser applies position-try flips below !important declarations, so a forced position-area never flips (verified 2026-12-27: popup stayed below at 640px with 7px overflow). Below 640px no badge-relative placement fits the popup's width, so without span-all the browser keeps "below" with no room, and focus moving into the dialog scrolls the page (reported on iPhone Vivaldi).
