---
id: 01MANWVWSQGGY6M1WMJXT95QKA
anchor: function searchPackages
created: 2026-12-25T06:05:30Z
norm: '1'
sig: f01b7933b8efaba9
body_hash: 71632c8bf2eb4486
raw_hash: e0d57f09a5f5ae7e
lines: 31-57
---

performance.mark("aqua:search") must stay as the first statement, once per call: e2e/performance.spec.ts counts these marks to prove the search runs only in the deferred render (React Compiler once folded it into the urgent render, 2 calls per key). Removing or moving it under the empty-query return breaks that guard.
