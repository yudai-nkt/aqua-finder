---
id: 01MANYSPFE3CF246PVF3YNRNS3
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: 77cca8d237567bab
body_hash: e092447e220bc13b
raw_hash: 74ca5ffa83b06f46
lines: 1-49
---

Reset flags by writing the defaults to localStorage, not localStorage.clear(): generateFlags.ts falls back to the module-level memoryRaw when the key is missing, so a cleared key would bring back the previous test's flags.
