---
id: 01MANX8JRFWNBK3ZWHKXMG1X2G
anchor: function start
created: 2026-12-25T06:12:26Z
norm: '1'
sig: 8959f97b973fffd3
body_hash: 5dac12ec7d74b5c2
raw_hash: acc31b8e1d6b049d
lines: 60-80
---

On failure, record attempt.failure before rejecting complete: a render can catch the rejection via use() before the error snapshot reaches React, and RegistryGate's boundary identifies it through isLoadFailure.
