---
id: 01MANZSM5VGZ15S0N2SJ41MQAP
anchor: function installRegistryHold
created: 2026-12-25T06:56:42Z
norm: '1'
sig: afdd77962c18f177
body_hash: 3bb08b92fb16d319
raw_hash: 4b286601b0cecb33
lines: 55-96
---

Match only the whole registry path: per-package files also end in /registry.yaml and must not be held. Resolve the URL against location.href, since the app also fetches relative URLs (RSC payloads) through this wrapper.
