---
id: 01MANWRS4DJ94X8T3EJ2NPV1K3
anchor: method subscribe
created: 2026-12-25T06:03:48Z
norm: '1'
sig: d4729c710600c453
body_hash: c41c0e1bd98bd2df
raw_hash: 8967c62f971ed763
lines: 86-90
---

Unsubscribing must never abort the load: StrictMode unsubscribes and resubscribes on mount, and aborting would bring back the duplicate, aborted registry request.
