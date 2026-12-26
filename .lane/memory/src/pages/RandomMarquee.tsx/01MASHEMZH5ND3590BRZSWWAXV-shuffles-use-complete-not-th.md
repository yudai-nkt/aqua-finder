---
id: 01MASHEMZH5ND3590BRZSWWAXV
anchor: function Cards
created: 2026-12-26T16:03:00Z
norm: '1'
sig: 8facab4a1d6faf12
body_hash: 84fc19044e8c5118
raw_hash: d1a778164e9990df
lines: 70-113
---

Shuffles use(complete), not the streamed packages: picking from what's loaded so far favours the registry's early, alphabetical entries (same reason as RandomPage). The list is a roving tabindex so the thousands of cards are one Tab stop. The row moves by transform, which scrolling can't undo (a card past the left edge is outside the scroll range), so keyboard focus moves the row by the animation's currentTime (focusCard) and Tab from outside lands on the first card in clear view; never call animation.pause(), which would override the CSS play-state (pinned by 'after the row has moved, Tab lands on a card in view').
