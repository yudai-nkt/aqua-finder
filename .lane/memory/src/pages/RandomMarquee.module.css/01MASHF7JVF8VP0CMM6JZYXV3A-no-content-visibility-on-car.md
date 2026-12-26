---
id: 01MASHF7JVF8VP0CMM6JZYXV3A
anchor: '@file'
created: 2026-12-26T16:03:19Z
norm: '1'
sig: 168cb628e42a6097
body_hash: f19e4e0b298eb60a
raw_hash: 74b13a7155218bf3
lines: 1-188
---

No content-visibility on .card: its paint containment clips the ::after overlay to the card's rounded padding box, so the corners stop being the link (pinned by 'the whole card is its link'); without it, 4x-throttled Chromium showed one ~51ms task on load and smooth motion (checked 2026-12-27). .card has a fixed height (two lines of name, two of description) so the row doesn't change height as taller cards pass (pinned by 'the row keeps one height').
