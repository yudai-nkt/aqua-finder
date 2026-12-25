---
id: 01MANYSPDBNP9N9MGX5K1PPZ1W
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: edf1f0b3b89a67af
body_hash: 9a3ca1f72e6da81d
raw_hash: ca633b08dd842cf8
lines: 1-41
---

Browser project must use react({ compiler: true }) and must NOT include funstackStatic (it mounts client components directly); src/test/compiler.test.tsx guards that the compiler ran. Tests render in React's development build (NODE_ENV=test) without StrictMode (vitest-browser-react default).
