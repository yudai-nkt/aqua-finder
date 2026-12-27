---
id: 01MARMYZCFD8AYEPK1M486VSN4
anchor: '@file'
created: 2026-12-26T07:45:06Z
norm: '1'
sig: b16dde82e3cde20f
body_hash: 907c92aaaffd06af
raw_hash: 106f5887dcccad8e
vouched: 2026-12-27T04:50:16Z
lines: 1-373
---

The whole related card is clickable through .relatedName::after (inset -1px over the card's border, radius 8px like the card). Don't wrap the card in <a>: the link's accessible name would then include the description. With inset 0 the card's rounded corners fall outside the overlay and miss the click (pinned by 'the whole card is the link…').
