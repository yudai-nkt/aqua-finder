---
id: 01MANWRS60M7859VCTS2RDYRXB
anchor: function RegistryProvider
created: 2026-12-25T06:03:48Z
norm: '1'
sig: 982abc9f3c800d6c
body_hash: 7bb76b99a1709167
raw_hash: 846138164f64b364
lines: 12-31
---

Apply store notifications inside startTransition, not via useSyncExternalStore: uSES updates are synchronous and would make every network-chunk batch an urgent render that competes with typing.
