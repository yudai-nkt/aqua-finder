---
id: 01MASGYMJ59F2E7J8E1H1094GP
anchor: function HomePage
created: 2026-12-26T15:54:15Z
norm: '1'
---

RandomMarquee mounts on the deferred query being empty, not the live one: the first keystroke's urgent render must not unmount thousands of cards (it would show up in e2e/performance.spec.ts's urgent-render probe). Clearing the box remounts it with a fresh shuffle.
