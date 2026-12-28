---
id: 01MAVYKK1V7HCSAKPAAFDXVG0T
anchor: '@file'
created: 2026-12-27T14:31:22Z
norm: '1'
sig: c6e259bab043bcfa
body_hash: f05a699b5c8e2213
raw_hash: 300a3cdae164bcb1
vouched: 2026-12-28T13:43:11Z
lines: 1-131
supersedes: 01MAVK6Z4CFYE3TQP4F4FYZ85Y
---

The teardrop tile (src/styles/teardrops.svg, background-size here) must keep height/width within ~0.3% of sqrt(3) so the drops form equilateral triangles, and both sides even whole px so split edge drops line up and the offset row lands on whole pixels. No test pins this; re-derive the viewBox from the tile size (drops at 0.7 scale) when changing it.
