---
id: 01MARMYZCFD8AYEPK1M486VSN4
anchor: '@file'
created: 2026-12-26T07:45:06Z
norm: '1'
sig: b16dde82e3cde20f
body_hash: 49221902a2ffb5a6
raw_hash: ca4aec18fa355c03
vouched: 2026-12-27T05:02:24Z
lines: 1-373
---

The whole related card is clickable through .relatedName::after (inset -1px over the card's border, radius 8px like the card). Don't wrap the card in <a>: the link's accessible name would then include the description. With inset 0 the card's rounded corners fall outside the overlay and miss the click (pinned by 'the whole card is the link…').
