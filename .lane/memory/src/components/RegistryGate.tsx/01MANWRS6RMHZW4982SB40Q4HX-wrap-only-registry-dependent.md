---
id: 01MANWRS6RMHZW4982SB40Q4HX
anchor: function RegistryGate
created: 2026-12-25T06:03:48Z
norm: '1'
sig: 2ed6ee1735d6be47
body_hash: a9e51ffdf51fa823
raw_hash: 1a6f1e83f6973302
lines: 14-32
---

Wrap only registry-dependent pages (home, package detail, /random), inside the page component. /privacy and the not-found page must stay ungated so they render while GitHub is down; a nested gating route would shift the match index navigateFromRandom writes state at.
