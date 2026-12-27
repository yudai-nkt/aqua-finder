---
id: 01MATCZ91FZC8VAGV5Q84KM7GZ
anchor: function Cards
created: 2026-12-27T00:03:56Z
norm: '1'
sig: 8facab4a1d6faf12
body_hash: 826f80ad9d3d0f10
raw_hash: f56bf0d648b57760
lines: 70-115
---

Shuffles use(complete), not the streamed packages: picking from what's loaded so far favours the registry's early, alphabetical entries (same reason as RandomPage). The list is a roving tabindex so the thousands of cards are one Tab stop. The row moves by transform, which scrolling can't undo (a card past the left edge is outside the scroll range), so keyboard focus moves the row by the animation's currentTime (focusCard); never call animation.pause(), which would override the CSS play-state. Tab from outside lands on the card nearest the clear area's left edge (round, not 'first wholly in view'): the row never stops, so the edge card is almost always a pixel into the fade, and ceil skipped it, which also made the Tab tests pass only if Tab came within ~12ms of the render (failed on CI, 2026-12-27). Pinned by 'after the row has moved (… ms), Tab lands on the card nearest the left edge'.
