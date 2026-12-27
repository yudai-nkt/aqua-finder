---
id: 01MANYSPFE3CF246PVF3YNRNS3
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: 77cca8d237567bab
body_hash: d95e0c50074fd60d
raw_hash: 7640b9301c3524ac
vouched: 2026-12-25T07:45:35Z
lines: 1-49
---

Reset flags by writing the defaults to localStorage, not localStorage.clear(): generateFlags.ts falls back to the module-level memoryRaw when the key is missing, so a cleared key would bring back the previous test's flags.
