---
id: 01MANWRS56HVCVSNXNF4QGK0GS
anchor: method retry
created: 2026-12-25T06:03:48Z
norm: '1'
sig: 0183b9d906bc4c6d
body_hash: bc6a7b225f4ed6ab
raw_hash: 1acf201d6680d864
lines: 91-97
---

retry must abort the previous attempt's controller: loadRegistry only drops late batches via signal.aborted, so without the abort the old stream's batches would be appended to the new attempt (duplicates).
