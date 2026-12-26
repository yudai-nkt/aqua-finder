---
id: 01MAS5CY8SF60PV2R5KVZZQVWR
anchor: function PackageTitle
created: 2026-12-26T12:32:21Z
norm: '1'
---

The h1 splits the name into inline-block parts (slash kept at the end of each part but the last) so narrow screens break after a slash, not at a hyphen: <wbr> alone keeps the hyphen breaks, since the browser takes the last break that fits. A part longer than a line still wraps inside via .title's overflow-wrap. Inline-blocks make Chrome name the heading 'owner/ name', hence aria-label={name} (pinned by 'at 375px … breaks after the slash').
