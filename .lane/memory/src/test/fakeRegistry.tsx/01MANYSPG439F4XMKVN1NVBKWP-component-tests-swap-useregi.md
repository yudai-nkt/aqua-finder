---
id: 01MANYSPG439F4XMKVN1NVBKWP
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: a7c0962a821b769c
body_hash: 2dd08595464c6c92
raw_hash: cdc17d1e832bf67e
lines: 1-51
---

Component tests swap useRegistry via vi.mock('../registry/RegistryProvider.tsx', () => import('../test/fakeRegistry.tsx')); keep its exports in step with RegistryProvider's (useRegistry; Registry shape) or the mocked module silently lacks them.
