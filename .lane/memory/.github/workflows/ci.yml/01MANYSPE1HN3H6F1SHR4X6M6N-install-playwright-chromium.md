---
id: 01MANYSPE1HN3H6F1SHR4X6M6N
anchor: '@file'
created: 2026-12-25T06:39:15Z
norm: '1'
sig: 8e7430f31889b761
body_hash: 3bcc268ea90c3b22
raw_hash: 75df94ed65e17850
vouched: 2026-12-25T07:58:52Z
lines: 1-82
---

Install Playwright Chromium must run before pnpm test: the Vitest browser project needs Chromium, not just the E2E step. @vitest/browser-playwright resolves the same playwright as @playwright/test, so one install serves both.
