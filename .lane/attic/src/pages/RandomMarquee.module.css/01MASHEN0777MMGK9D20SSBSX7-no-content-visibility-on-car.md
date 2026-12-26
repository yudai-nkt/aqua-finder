---
id: 01MASHEN0777MMGK9D20SSBSX7
anchor: '@file'
created: 2026-12-26T16:03:00Z
norm: '1'
---

No content-visibility on .card: its paint containment clips the ::after overlay to the card's rounded padding box, so the corners stop being the link (pinned by 'the whole card is its link'); without it, 4x-throttled Chromium showed one ~51ms task on load and smooth motion (checked 2026-12-27). The name is clamped on .nameText, not the link: a -webkit-box link becomes the overlay's containing block and shrinks it to the name. .card has a fixed height so the row doesn't change height as taller cards pass.
