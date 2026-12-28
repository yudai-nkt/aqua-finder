---
id: 01MAVYKK1V7HCSAKPAAFDXVG0T
anchor: '@file'
created: 2026-12-27T14:31:22Z
norm: '1'
sig: c6e259bab043bcfa
body_hash: 9732ebe82017d7df
raw_hash: 83aa8a298b40c952
vouched: 2026-12-28T05:54:39Z
lines: 1-131
supersedes: 01MAVK6Z4CFYE3TQP4F4FYZ85Y
---

The teardrop tile (src/styles/teardrops.svg, background-size here) must keep height/width within ~0.3% of sqrt(3) so the drops form equilateral triangles, and both sides even whole px so split edge drops line up and the offset row lands on whole pixels. No test pins this; re-derive the viewBox from the tile size (drops at 0.7 scale) when changing it.
