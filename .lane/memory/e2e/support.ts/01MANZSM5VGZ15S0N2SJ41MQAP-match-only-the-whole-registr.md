---
id: 01MANZSM5VGZ15S0N2SJ41MQAP
anchor: function installRegistryHold
created: 2026-12-25T06:56:42Z
norm: '1'
---

Match only the whole registry path: per-package files also end in /registry.yaml and must not be held. Resolve the URL against location.href, since the app also fetches relative URLs (RSC payloads) through this wrapper.
