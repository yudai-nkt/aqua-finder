---
id: 01MATWQRH0RXX2E6YH7Q5PGPZ0
anchor: function Verification
created: 2026-12-27T04:39:27Z
norm: '1'
---

The popovers are JS-free (no open props on Popover.Root), so every popup is in the DOM, closed, from the server HTML on: text checks on the section (Playwright toContainText, textContent) also see the closed popups' text. Adding any open prop switches to library mode: content then mounts only when open and does not work before hydration.
