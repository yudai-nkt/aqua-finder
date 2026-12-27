---
id: 01MATWQRH0RXX2E6YH7Q5PGPZ0
anchor: function Verification
created: 2026-12-27T04:39:27Z
norm: '1'
sig: cf197042f6439ca9
body_hash: 05e2f07aa7c6cd11
raw_hash: 9ba1e715e8c469b4
lines: 173-219
---

The popovers are JS-free (no open props on Popover.Root), so every popup is in the DOM, closed, from the server HTML on: text checks on the section (Playwright toContainText, textContent) also see the closed popups' text. Adding any open prop switches to library mode: content then mounts only when open and does not work before hydration.
