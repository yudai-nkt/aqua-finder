---
id: 01MANYSPER2C6PGE38GG06FYE4
anchor: function clearClipboard
created: 2026-12-25T06:39:15Z
norm: '1'
sig: c9a0c3f1279bd3c8
body_hash: 75bb56905e9fe0b0
raw_hash: 79324949f0a8e700
lines: 7-10
---

Chromium rejects navigator.clipboard calls with 'Document is not focused' until the test page is clicked, so clear only after page.elementLocator(document.body).click().
