---
id: 01MARMYW7M335E4KGZ1YJ4BGZC
anchor: .relatedName::after
created: 2026-12-26T07:45:03Z
norm: '1'
---

The whole related card is clickable through .relatedName::after (inset -1px over the card's border, radius 8px like the card). Don't wrap the card in <a>: the link's accessible name would then include the description. With inset 0 the card's rounded corners fall outside the overlay and miss the click (pinned by 'the whole card is the link…').
