---
id: 01MANZSM53ARYZXYWDG1T6K97N
anchor: function loadPackageFile
created: 2026-12-25T06:56:42Z
norm: '1'
sig: 4806b7ce47fd1a0c
body_hash: f27e31ae0cb1bcc7
raw_hash: b18a2994b0fd89f0
vouched: 2026-12-25T12:08:33Z
lines: 15-29
---

Must never reject: a rejection would reach RegistryGate's LoadFailureBoundary, which rethrows non-registry errors to the page error boundary. Only the whole-registry load may show an error box.
