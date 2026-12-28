---
id: 01MAX1A0PBEPEJK7KQ80AR6FAW
anchor: function CopyButton
created: 2026-12-28T00:37:48Z
norm: '1'
sig: 9b5053149989772a
body_hash: 6ddb31218ce354f6
raw_hash: 8aedc4e2229b49ae
lines: 14-76
---

The Copied / Copy failed feedback resets after 2s (setTimeout in an effect keyed on result), besides on blur and on a new text. The first version had no timer and the original spec already said 'briefly'; a UI feedback duration is not one of the perf knobs the project avoids (no debounce/batch sizes). Tests drive it with vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); expect.element still polls on real timers.
