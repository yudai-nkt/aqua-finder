---
id: 01MAP73XZZPR4373882JPKG1FW
anchor: function matchesNewestVersion
created: 2026-12-25T09:04:39Z
norm: '1'
sig: 5c64e75b1da21507
body_hash: 8f669184540745f7
raw_hash: e46659963664cebf
lines: 23-67
---

Unknown (tag-text tests: startsWith/contains/matches) must stay null and be skipped, never treated as a match: in aqua-registry they single out nightly/preview/lib- tags. Treating them as true picks the wrong override for foundry, zig, watchexec, herdr, qpdf (survey of 2,445 entries, 2026-12-25). Known miss: linkerd/linkerd2 (newest is 'startsWith edge-'), which falls back to the top level.
