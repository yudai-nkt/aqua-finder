---
id: 01MANZSM53ARYZXYWDG1T6K97N
anchor: function loadPackageFile
created: 2026-12-25T06:56:42Z
norm: '1'
---

Must never reject: a rejection would reach RegistryGate's LoadFailureBoundary, which rethrows non-registry errors to the page error boundary. Only the whole-registry load may show an error box.
