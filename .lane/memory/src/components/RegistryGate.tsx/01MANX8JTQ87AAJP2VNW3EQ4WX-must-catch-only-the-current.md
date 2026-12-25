---
id: 01MANX8JTQ87AAJP2VNW3EQ4WX
anchor: class LoadFailureBoundary
created: 2026-12-25T06:12:26Z
norm: '1'
sig: 18f3d5f27196183f
body_hash: 2db76acd41f80ddf
raw_hash: 9fd8459bd5ca2c54
lines: 48-62
---

Must catch only the current attempt's load failure and rethrow everything else, so genuine render bugs still reach Layout's PageErrorBoundary; it resets when the attempt promise changes (Retry).
