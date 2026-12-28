---
id: 01MAY9NDK0F9B0VS9AWDQCYR8X
anchor: function measureFooter
created: 2026-12-28T12:23:05Z
norm: '1'
sig: 62589e3157e2b2a7
body_hash: c79384aa415c3d5e
raw_hash: c4f8294c1927b82e
lines: 144-156
---

Always await screen.unmount() in component tests: an unawaited unmount leaves React's act scope open (IS_REACT_ACT_ENVIRONMENT stays true), and a later test that awaits page.viewport() before render then commits nothing at all (empty container, no Suspense fallback), failing with 'Cannot find element' after 15s.
