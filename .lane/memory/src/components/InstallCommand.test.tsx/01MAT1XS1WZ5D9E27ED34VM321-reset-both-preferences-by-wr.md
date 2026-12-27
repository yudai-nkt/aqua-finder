---
id: 01MAT1XS1WZ5D9E27ED34VM321
anchor: '@file'
created: 2026-12-26T20:50:53Z
norm: '1'
sig: 77cca8d237567bab
body_hash: b7e761982aae3767
raw_hash: c929072398ed0c95
vouched: 2026-12-27T05:16:26Z
lines: 1-140
---

Reset both preferences by writing their defaults (generate flags JSON, install tool "aqua"), never by removing the keys: storedPreference falls back to its module-level memoryRaw when a key is missing, so a removed key brings back the previous test's value (a removed install-tool key made the arrow-key test start on mise and fail).
