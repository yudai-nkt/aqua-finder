---
id: 01MAVK6Z4CFYE3TQP4F4FYZ85Y
anchor: '@file'
created: 2026-12-27T11:12:14Z
norm: '1'
sig: c6e259bab043bcfa
body_hash: 57e7c9121e26ff20
raw_hash: 68ce680025afa468
lines: 1-131
---

The Home teardrop tile (src/styles/teardrops.svg, background-size here) must keep height/width within ~0.3% of sqrt(3) so the drops form equilateral triangles, and both sides even whole px so split edge drops line up and the offset row lands on whole pixels; src/styles/teardrops.test.ts checks the geometry, size and 8% opacity.
