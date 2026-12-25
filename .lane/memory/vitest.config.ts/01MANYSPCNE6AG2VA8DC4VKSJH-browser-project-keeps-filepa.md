---
id: 01MANYSPCNE6AG2VA8DC4VKSJH
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: edf1f0b3b89a67af
body_hash: 9a3ca1f72e6da81d
raw_hash: ca633b08dd842cf8
lines: 1-41
---

Browser project keeps fileParallelism: false: all pages in the headless Chromium share one system clipboard (verified: two parallel files writing/reading it saw each other's text), so CopyButton and GenerateCommand tests would flake in parallel.
